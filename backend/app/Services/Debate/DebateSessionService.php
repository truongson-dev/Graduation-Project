<?php

namespace App\Services\Debate;

use App\Exceptions\DebateConflictException;
use App\Models\DebateSession;
use App\Models\DebateTopic;
use App\Models\DebateTurn;
use App\Models\User;
use App\Support\DebateScript;
use Carbon\CarbonInterface;
use Closure;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

class DebateSessionService
{
    public function __construct(
        private readonly DebateTopicService $topicService,
    ) {}

    /**
     * Create a debate session with its fixed six-turn script.
     *
     * @param  array<string, mixed>  $data
     */
    public function createSession(User $user, array $data): DebateSession
    {
        $language = (string) $data['language'];
        $side = (string) $data['side'];

        if (array_key_exists('topic_id', $data) && $data['topic_id'] !== null) {
            $topic = DebateTopic::query()->active()->find((int) $data['topic_id']);

            if ($topic === null) {
                throw ValidationException::withMessages([
                    'topic_id' => 'Chủ đề không tồn tại hoặc đã ngừng sử dụng.',
                ]);
            }

            if ($topic->language !== $language) {
                throw ValidationException::withMessages([
                    'topic_id' => 'Chủ đề không đúng ngôn ngữ của phiên.',
                ]);
            }

            $topicId = $topic->id;
            $topicText = $topic->title;
            $topicSource = 'bank';
        } else {
            $topicId = null;
            $topicText = $this->topicService->validateCustomTopic((string) ($data['topic_text'] ?? ''), $language);
            $topicSource = 'custom';
        }

        return DB::transaction(function () use ($user, $language, $side, $topicId, $topicText, $topicSource): DebateSession {
            User::query()->whereKey($user->id)->lockForUpdate()->first();

            $now = now();
            $openSession = DebateSession::query()
                ->where('user_id', $user->id)
                ->whereIn('status', ['preparing', 'in_progress'])
                ->orderByDesc('created_at')
                ->lockForUpdate()
                ->first();

            if ($openSession !== null) {
                if ($this->isStale($openSession, $now)) {
                    $openSession->update([
                        'status' => 'cancelled',
                        'error_message' => 'Phiên đã bị hủy do không hoạt động quá 30 phút.',
                    ]);
                } else {
                    throw new DebateConflictException(
                        'Bạn đang có một phiên tranh biện chưa hoàn thành. Vui lòng hoàn tất hoặc hủy phiên đó trước.',
                        [
                            'active_session_id' => $openSession->id,
                            'session_id' => $openSession->id,
                            'status' => $openSession->status,
                            'current_turn_index' => (int) $openSession->current_turn_index,
                        ]
                    );
                }
            }

            $this->assertDailyCreationLimit($user, $now);

            $inputMode = 'text';
            $session = DebateSession::query()->create([
                'user_id' => $user->id,
                'topic_id' => $topicId,
                'topic_text' => $topicText,
                'topic_source' => $topicSource,
                'language' => $language,
                'learner_side' => $side,
                'input_mode' => $inputMode,
                'status' => 'preparing',
                'current_turn_index' => 0,
                'prep_ends_at' => $now->copy()->addSeconds(DebateScript::prepSeconds($inputMode)),
                'last_activity_at' => $now,
            ]);

            foreach (DebateScript::turns() as $definition) {
                $session->turns()->create([
                    'turn_index' => $definition['index'],
                    'phase' => $definition['phase'],
                    'side' => $definition['side'],
                    'speaker' => DebateScript::speakerFor($definition['index'], $side),
                    'status' => 'pending',
                ]);
            }

            return $session->load('turns');
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return LengthAwarePaginator<int, DebateSession>
     */
    public function listForUser(User $user, array $filters): LengthAwarePaginator
    {
        $perPage = max(1, min((int) ($filters['per_page'] ?? 15), 50));

        return $user->debateSessions()
            ->with('turns')
            ->when(isset($filters['status']), fn ($query) => $query->where('status', $filters['status']))
            ->when(isset($filters['language']), fn ($query) => $query->where('language', $filters['language']))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);
    }

    public function findForUser(User $user, string $sessionId): DebateSession
    {
        return $user->debateSessions()
            ->with(['turns', 'topic'])
            ->findOrFail($sessionId);
    }

    /**
     * Start a session or skip the prep countdown idempotently.
     */
    public function start(User $user, string $sessionId): DebateSession
    {
        return $this->performLockedAction($user, $sessionId, function (DebateSession $session, CarbonInterface $now): DebateSession {
            if ($session->status === 'preparing') {
                $this->startSessionLocked($session, $now);
            } elseif ($session->status === 'in_progress') {
                $session->last_activity_at = $now;
                $session->save();
            } else {
                throw $this->conflict('Phiên tranh biện không thể bắt đầu ở trạng thái hiện tại.', $session);
            }

            return $session->fresh(['turns']);
        });
    }

    /**
     * Cancel an open session.
     */
    public function cancel(User $user, string $sessionId): DebateSession
    {
        return $this->performLockedAction($user, $sessionId, function (DebateSession $session, CarbonInterface $now): DebateSession {
            if (! in_array($session->status, ['preparing', 'in_progress'], true)) {
                throw $this->conflict('Chỉ có thể hủy phiên đang chuẩn bị hoặc đang diễn ra.', $session);
            }

            $session->status = 'cancelled';
            $session->last_activity_at = $now;
            $session->error_message = null;
            $session->save();

            return $session->fresh(['turns']);
        });
    }

    /**
     * Delete a terminal session owned by the user.
     */
    public function delete(User $user, string $sessionId): void
    {
        $outcome = DB::transaction(function () use ($user, $sessionId): array {
            $session = DebateSession::query()
                ->whereKey($sessionId)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if ($session === null) {
                return ['throw' => (new ModelNotFoundException)->setModel(DebateSession::class, [$sessionId])];
            }

            if (! in_array($session->status, ['completed', 'cancelled', 'failed'], true)) {
                return ['throw' => $this->conflict('Chỉ có thể xóa phiên đã kết thúc.', $session)];
            }

            $session->delete();

            return ['value' => null];
        });

        if (array_key_exists('throw', $outcome)) {
            throw $outcome['throw'];
        }
    }

    /**
     * Lock an owned session, cancel stale sessions, and execute the callback in a transaction.
     *
     * @template T
     *
     * @param  Closure(DebateSession, CarbonInterface): T  $callback
     * @return T
     */
    public function performLockedAction(User $user, string $sessionId, Closure $callback): mixed
    {
        $outcome = DB::transaction(function () use ($user, $sessionId, $callback): array {
            $session = DebateSession::query()
                ->whereKey($sessionId)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if ($session === null) {
                return ['throw' => (new ModelNotFoundException)->setModel(DebateSession::class, [$sessionId])];
            }

            $now = now();

            if ($this->isStale($session, $now)) {
                $session->status = 'cancelled';
                $session->error_message = 'Phiên đã bị hủy do không hoạt động quá 30 phút.';
                $session->save();

                return ['throw' => new DebateConflictException(
                    'Phiên tranh biện đã bị hủy do không hoạt động quá 30 phút.',
                    $this->conflictContext($session)
                )];
            }

            $value = $callback($session, $now);

            if ($value instanceof DebateConflictException) {
                return ['throw' => $value];
            }

            return ['value' => $value];
        });

        if (array_key_exists('throw', $outcome)) {
            throw $outcome['throw'];
        }

        return $outcome['value'];
    }

    /**
     * Determine whether an open session has exceeded the inactivity limit.
     */
    public function isStale(DebateSession $session, CarbonInterface $now): bool
    {
        if (! in_array($session->status, ['preparing', 'in_progress'], true)) {
            return false;
        }

        $lastActivity = $session->last_activity_at ?? $session->created_at;

        if ($lastActivity === null) {
            return false;
        }

        return $lastActivity->lt($now->copy()->subMinutes((int) config('debate.inactivity_cancel_minutes', 30)));
    }

    /**
     * Start a preparing session and activate turn one.
     */
    public function startSessionLocked(DebateSession $session, CarbonInterface $now): void
    {
        $session->status = 'in_progress';
        $session->started_at = $now;
        $session->current_turn_index = 1;
        $session->last_activity_at = $now;
        $session->error_message = null;
        $session->save();

        $turn = $session->turns()->where('turn_index', 1)->lockForUpdate()->firstOrFail();

        if ($turn->speaker === 'learner') {
            $turn->started_at = $now;
            $turn->deadline_at = $now->copy()->addSeconds(
                DebateScript::durationSeconds($turn->phase, $session->input_mode)
            );
            $turn->save();
        }
    }

    /**
     * Auto-start a preparing session once its prep countdown has elapsed.
     */
    public function ensureStartedIfPrepElapsed(DebateSession $session, CarbonInterface $now): void
    {
        if ($session->status !== 'preparing' || $session->prep_ends_at === null) {
            return;
        }

        if ($now->greaterThanOrEqualTo($session->prep_ends_at)) {
            $this->startSessionLocked($session, $now);
        }
    }

    /**
     * Advance the session after a turn completes or is skipped. Returns true when judging begins.
     */
    public function advanceAfterTurnLocked(DebateSession $session, DebateTurn $turn, CarbonInterface $now): bool
    {
        $session->last_activity_at = $now;

        if ((int) $turn->turn_index >= count(DebateScript::turns())) {
            $session->status = 'judging';
            $session->judging_started_at = $now;
            $session->error_message = null;
            $session->save();

            return true;
        }

        $nextIndex = (int) $turn->turn_index + 1;
        $session->current_turn_index = $nextIndex;
        $session->save();

        $nextTurn = $session->turns()->where('turn_index', $nextIndex)->lockForUpdate()->firstOrFail();

        if ($nextTurn->speaker === 'learner' && $nextTurn->status === 'pending') {
            $nextTurn->started_at = $now;
            $nextTurn->deadline_at = $now->copy()->addSeconds(
                DebateScript::durationSeconds($nextTurn->phase, $session->input_mode)
            );
            $nextTurn->save();
        }

        return false;
    }

    /**
     * @param  array<string, mixed>  $extra
     */
    public function conflict(
        string $message,
        DebateSession $session,
        ?DebateTurn $turn = null,
        array $extra = [],
    ): DebateConflictException {
        return new DebateConflictException($message, $this->conflictContext($session, $turn, $extra));
    }

    /**
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    public function conflictContext(
        DebateSession $session,
        ?DebateTurn $turn = null,
        array $extra = [],
    ): array {
        if ($turn === null) {
            $turn = $session->relationLoaded('turns')
                ? $session->turns->firstWhere('turn_index', $session->current_turn_index)
                : $session->turns()->where('turn_index', $session->current_turn_index)->first();
        }

        return array_merge([
            'session_id' => $session->id,
            'status' => $session->status,
            'current_turn_index' => (int) $session->current_turn_index,
            'current_speaker' => $turn?->speaker,
            'current_turn_status' => $turn?->status,
        ], $extra);
    }

    private function assertDailyCreationLimit(User $user, CarbonInterface $now): void
    {
        $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
        $dayStart = $now->copy()->setTimezone($timezone)->startOfDay()->utc();
        $dayEnd = $now->copy()->setTimezone($timezone)->endOfDay()->utc();

        $count = DebateSession::query()
            ->where('user_id', $user->id)
            ->whereBetween('created_at', [$dayStart, $dayEnd])
            ->count();

        $max = max(1, (int) config('debate.limits.max_sessions_per_day', 15));

        if ($count >= $max) {
            throw new HttpException(
                429,
                "Bạn đã tạo tối đa {$max} phiên tranh biện trong hôm nay. Vui lòng quay lại vào ngày mai."
            );
        }
    }
}
