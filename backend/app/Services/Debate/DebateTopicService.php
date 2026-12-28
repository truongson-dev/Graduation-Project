<?php

namespace App\Services\Debate;

use App\Ai\Support\PreflightGuard;
use App\Ai\Support\PromptGuard;
use App\Ai\Support\SecurityLogger;
use App\Enums\AdminAuditAction;
use App\Models\AdminAuditLog;
use App\Models\DebateTopic;
use App\Models\User;
use App\Support\CommunityTextHelper;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

class DebateTopicService
{
    public function __construct(
        private readonly PreflightGuard $preflightGuard,
    ) {}

    /**
     * Paginate active debate topics for learners.
     *
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, DebateTopic>
     */
    public function paginateForLearner(array $filters): LengthAwarePaginator
    {
        $perPage = max(1, min((int) ($filters['per_page'] ?? 15), 50));
        $q = $filters['q'] ?? null;

        return DebateTopic::query()
            ->active()
            ->when(isset($filters['language']), fn (Builder $query) => $query->where('language', $filters['language']))
            ->when(isset($filters['category']), fn (Builder $query) => $query->where('category', $filters['category']))
            ->when(isset($filters['difficulty']), fn (Builder $query) => $query->where('difficulty', $filters['difficulty']))
            ->when(is_string($q) && $q !== '', function (Builder $query) use ($q): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($q).'%';
                $query->where(function (Builder $subQuery) use ($pattern): void {
                    $subQuery->whereRaw("title LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereRaw("description LIKE ? ESCAPE '!'", [$pattern]);
                });
            })
            ->orderBy('id')
            ->paginate($perPage);
    }

    /**
     * Validate and moderate a learner-written custom debate topic.
     *
     * @throws ValidationException
     */
    public function validateCustomTopic(string $topic, string $language): string
    {
        $trimmed = CommunityTextHelper::trimUnicode($topic);
        $min = (int) config('debate.limits.min_topic_chars', 10);
        $max = (int) config('debate.limits.max_topic_chars', 200);
        $length = mb_strlen($trimmed);

        if ($length < $min || $length > $max) {
            throw ValidationException::withMessages([
                'topic_text' => "Chủ đề tranh biện phải có từ {$min} đến {$max} ký tự.",
            ]);
        }

        if (PromptGuard::containsInjection(PromptGuard::normalize($trimmed))) {
            $user = auth()->user();
            SecurityLogger::warning('debate_topic_rejected', $user instanceof User ? $user : null, [
                'reason' => 'prompt_injection',
                'language' => $language,
            ]);

            throw ValidationException::withMessages([
                'topic_text' => 'Chủ đề không phù hợp để tranh biện. Vui lòng nhập một mệnh đề tranh biện rõ ràng.',
            ]);
        }

        $this->assertNotDuplicateBankTopic($trimmed);

        $verdict = $this->preflightGuard->checkDebateTopic($trimmed, $language);

        if (! $verdict['is_safe']) {
            $user = auth()->user();
            SecurityLogger::warning('debate_topic_rejected', $user instanceof User ? $user : null, [
                'reason' => 'unsafe',
                'language' => $language,
            ]);

            throw ValidationException::withMessages([
                'topic_text' => 'Chủ đề không phù hợp với quy định kiểm duyệt. Vui lòng chọn chủ đề lành mạnh và tôn trọng.',
            ]);
        }

        if (! $verdict['is_debatable']) {
            throw ValidationException::withMessages([
                'topic_text' => 'Chủ đề cần là một mệnh đề tranh biện rõ ràng, không mơ hồ hoặc ghép nhiều ý.',
            ]);
        }

        if ($verdict['language'] !== $language) {
            $expectedLabel = $language === 'en' ? 'tiếng Anh' : 'tiếng Việt';

            throw ValidationException::withMessages([
                'topic_text' => "Chủ đề không đúng ngôn ngữ của phiên. Vui lòng nhập chủ đề bằng {$expectedLabel}.",
            ]);
        }

        return $trimmed;
    }

    /**
     * Paginate debate topics for admin management, including inactive and archived topics.
     *
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, DebateTopic>
     */
    public function paginateForAdmin(array $filters): LengthAwarePaginator
    {
        $perPage = max(1, min((int) ($filters['per_page'] ?? 15), 100));
        $q = $filters['q'] ?? null;
        $query = DebateTopic::query()->with('creator');

        $trashed = $filters['trashed'] ?? 'without';

        if ($trashed === 'with') {
            $query->withTrashed();
        } elseif ($trashed === 'only') {
            $query->onlyTrashed();
        }

        return $query
            ->when(isset($filters['language']), fn (Builder $builder) => $builder->where('language', $filters['language']))
            ->when(isset($filters['category']), fn (Builder $builder) => $builder->where('category', $filters['category']))
            ->when(isset($filters['difficulty']), fn (Builder $builder) => $builder->where('difficulty', $filters['difficulty']))
            ->when(
                array_key_exists('is_active', $filters) && $filters['is_active'] !== null,
                fn (Builder $builder) => $builder->where(
                    'is_active',
                    filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN)
                )
            )
            ->when(is_string($q) && $q !== '', function (Builder $builder) use ($q): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($q).'%';
                $builder->where(function (Builder $subQuery) use ($pattern): void {
                    $subQuery->whereRaw("title LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereRaw("description LIKE ? ESCAPE '!'", [$pattern]);
                });
            })
            ->latest('created_at')
            ->latest('id')
            ->paginate($perPage);
    }

    /**
     * Create an admin-managed debate topic and write an audit log.
     *
     * @param  array<string, mixed>  $data
     */
    public function createTopic(array $data, User $admin): DebateTopic
    {
        $topic = DebateTopic::query()->create([
            'title' => $data['title'],
            'description' => $data['description'] ?? null,
            'language' => $data['language'],
            'category' => $data['category'] ?? null,
            'difficulty' => $data['difficulty'] ?? 'medium',
            'is_active' => array_key_exists('is_active', $data) ? (bool) $data['is_active'] : true,
            'created_by' => $admin->id,
        ]);

        $this->writeAudit($admin, AdminAuditAction::DebateTopicCreated, $topic->id, [
            'topic_id' => $topic->id,
            'title' => $topic->title,
            'language' => $topic->language,
            'category' => $topic->category,
            'difficulty' => $topic->difficulty,
            'is_active' => $topic->is_active,
        ]);

        return $topic->load('creator');
    }

    /**
     * Update an admin-managed debate topic and write an audit log.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateTopic(DebateTopic $topic, array $data, User $admin): DebateTopic
    {
        $topic->fill(Arr::only($data, [
            'title',
            'description',
            'language',
            'category',
            'difficulty',
            'is_active',
        ]));

        $changedFields = array_keys($topic->getDirty());
        $topic->save();
        $topic->refresh();

        $this->writeAudit($admin, AdminAuditAction::DebateTopicUpdated, $topic->id, [
            'topic_id' => $topic->id,
            'title' => $topic->title,
            'language' => $topic->language,
            'changed_fields' => array_values($changedFields),
        ]);

        return $topic->load('creator');
    }

    /**
     * Soft-delete (archive) a debate topic and write an audit log.
     */
    public function archiveTopic(DebateTopic $topic, User $admin): void
    {
        $topicId = $topic->id;
        $title = $topic->title;
        $language = $topic->language;

        $topic->delete();

        $this->writeAudit($admin, AdminAuditAction::DebateTopicDeleted, $topicId, [
            'topic_id' => $topicId,
            'title' => $title,
            'language' => $language,
        ]);
    }

    private function assertNotDuplicateBankTopic(string $topic): void
    {
        $normalized = CommunityTextHelper::normalizeForSearch($topic);

        $existing = DebateTopic::query()
            ->get(['id', 'title'])
            ->first(
                static fn (DebateTopic $candidate): bool => CommunityTextHelper::normalizeForSearch($candidate->title) === $normalized
            );

        if ($existing instanceof DebateTopic) {
            throw ValidationException::withMessages([
                'topic_text' => "Chủ đề này đã có trong kho chủ đề: \"{$existing->title}\". Vui lòng chọn chủ đề đó hoặc nhập một mệnh đề khác.",
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    private function writeAudit(User $admin, AdminAuditAction $action, int $topicId, array $metadata): void
    {
        AdminAuditLog::query()->create([
            'admin_id' => $admin->id,
            'action' => $action,
            'subject_type' => 'debate_topic',
            'subject_id' => $topicId,
            'metadata' => $metadata,
        ]);
    }
}
