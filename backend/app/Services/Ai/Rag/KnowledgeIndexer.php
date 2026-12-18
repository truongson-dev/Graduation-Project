<?php

namespace App\Services\Ai\Rag;

use App\Ai\Support\PromptGuard;
use App\Enums\LessonType;
use App\Models\Course;
use App\Models\KnowledgeChunk;
use App\Models\Lesson;
use App\Models\Section;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class KnowledgeIndexer
{
    public function __construct(
        protected TextChunker $chunker,
        protected KnowledgeEmbedder $embedder,
    ) {}

    /**
     * Index all published lessons and FAQ files, pruning stale chunks.
     *
     * @return array{chunks: int, sources: int, embedded: int, embedding_failed: bool}
     */
    public function indexAll(bool $fresh = false): array
    {
        $materials = [];

        Course::query()
            ->published()
            ->with(['sections.lessons'])
            ->orderBy('sort_order')
            ->get()
            ->each(function (Course $course) use (&$materials): void {
                foreach ($course->sections as $section) {
                    foreach ($section->lessons as $lesson) {
                        $lesson->setRelation('section', $section->setRelation('course', $course));
                        $material = $this->buildLessonMaterial($lesson);
                        if ($material !== null) {
                            $materials[] = $material;
                        }
                    }
                }
            });

        $faqSourceIds = [];
        foreach ($this->faqFiles() as $file) {
            $material = $this->buildFaqMaterial($file);
            if ($material !== null) {
                $materials[] = $material;
                $faqSourceIds[] = $material['source_id'];
            }
        }

        if ($fresh) {
            KnowledgeChunk::query()->delete();
        }

        $stats = $this->syncMaterials($materials);

        // Remove chunks for lessons/courses that are no longer published or exist.
        $publishedLessonIds = Lesson::query()
            ->whereHas('section.course', function ($query): void {
                $query->published();
            })
            ->pluck('id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        KnowledgeChunk::query()
            ->where('source_type', 'lesson')
            ->when($publishedLessonIds !== [], fn ($query) => $query->whereNotIn('lesson_id', $publishedLessonIds))
            ->when($publishedLessonIds === [], fn ($query) => $query)
            ->delete();

        KnowledgeChunk::query()
            ->where('source_type', 'faq')
            ->when($faqSourceIds !== [], fn ($query) => $query->whereNotIn('source_id', $faqSourceIds))
            ->delete();

        return [
            'chunks' => KnowledgeChunk::query()->where('is_active', true)->count(),
            'sources' => count($materials),
            'embedded' => $stats['embedded'],
            'embedding_failed' => $stats['embedding_failed'],
        ];
    }

    /**
     * Index or remove a single lesson source.
     */
    public function indexLesson(int $lessonId): void
    {
        $lesson = Lesson::query()->with(['section.course'])->find($lessonId);

        if ($lesson === null || ! $this->isPublishedLesson($lesson)) {
            $this->removeSource('lesson', (string) $lessonId);

            return;
        }

        $material = $this->buildLessonMaterial($lesson);
        if ($material === null) {
            $this->removeSource('lesson', (string) $lessonId);

            return;
        }

        $this->syncMaterials([$material]);
    }

    /**
     * Reindex every lesson in a section, or remove its chunks when it no longer exists.
     */
    public function indexSection(int $sectionId): void
    {
        $section = Section::query()->with(['course', 'lessons'])->find($sectionId);

        if ($section === null || $section->course === null || ! $this->isPublishedCourse($section->course)) {
            $this->removeBySectionId($sectionId);

            return;
        }

        $materials = [];
        foreach ($section->lessons as $lesson) {
            $lesson->setRelation('section', $section);
            $material = $this->buildLessonMaterial($lesson);
            if ($material !== null) {
                $materials[] = $material;
            }
        }

        $this->syncMaterials($materials);
    }

    /**
     * Reindex every lesson in a course, or remove its chunks when it no longer exists.
     */
    public function indexCourse(int $courseId): void
    {
        $course = Course::query()->with(['sections.lessons'])->find($courseId);

        if ($course === null || ! $this->isPublishedCourse($course)) {
            $this->removeByCourseId($courseId);

            return;
        }

        $materials = [];
        foreach ($course->sections as $section) {
            foreach ($section->lessons as $lesson) {
                $lesson->setRelation('section', $section->setRelation('course', $course));
                $material = $this->buildLessonMaterial($lesson);
                if ($material !== null) {
                    $materials[] = $material;
                }
            }
        }

        $this->syncMaterials($materials);
    }

    public function removeSource(string $sourceType, string $sourceId): void
    {
        KnowledgeChunk::query()
            ->where('source_type', $sourceType)
            ->where('source_id', $sourceId)
            ->delete();
    }

    public function removeBySectionId(int $sectionId): void
    {
        KnowledgeChunk::query()->where('section_id', $sectionId)->delete();
    }

    public function removeByCourseId(int $courseId): void
    {
        KnowledgeChunk::query()->where('course_id', $courseId)->delete();
    }

    /**
     * Build the indexable material for one lesson without leaking answer keys.
     *
     * @return array{source_type: string, source_id: string, course_id: int, section_id: int, lesson_id: int, title: string, content: string, metadata: array<string, mixed>}|null
     */
    public function buildLessonMaterial(Lesson $lesson): ?array
    {
        $section = $lesson->section;
        $course = $section?->course;

        if ($section === null || $course === null || ! $this->isPublishedCourse($course)) {
            return null;
        }

        $content = is_array($lesson->content_json) ? $lesson->content_json : [];
        $parts = [
            '# '.$lesson->title,
            "Khóa học: {$course->title}",
            "Chương: {$section->title}",
        ];

        $type = $lesson->type;

        if ($type === LessonType::Theory) {
            $markdown = $content['markdown'] ?? null;
            if (is_string($markdown) && trim($markdown) !== '') {
                $parts[] = $markdown;
            }
        } elseif ($type === LessonType::Writing) {
            foreach (['prompt' => 'Đề bài', 'rubric' => 'Tiêu chí đánh giá', 'sample_answer' => 'Bài mẫu tham khảo'] as $key => $label) {
                $value = $content[$key] ?? null;
                if (is_string($value) && trim($value) !== '') {
                    $parts[] = "{$label}: {$value}";
                }
            }
        } elseif ($type === LessonType::Quiz) {
            $questions = is_array($content['questions'] ?? null) ? $content['questions'] : [];
            foreach ($questions as $index => $question) {
                if (! is_array($question)) {
                    continue;
                }

                $number = $index + 1;
                $text = is_string($question['text'] ?? null) ? $question['text'] : '';
                $parts[] = "Câu hỏi {$number}: {$text}";

                $options = is_array($question['options'] ?? null) ? $question['options'] : [];
                if ($options !== []) {
                    $labels = [];
                    foreach (array_values($options) as $optionIndex => $option) {
                        if (is_string($option) && trim($option) !== '') {
                            $labels[] = chr(65 + $optionIndex).'. '.$option;
                        }
                    }
                    if ($labels !== []) {
                        $parts[] = 'Các lựa chọn: '.implode(' | ', $labels);
                    }
                }

                $explanation = $question['explanation'] ?? null;
                if (is_string($explanation) && trim($explanation) !== '') {
                    $parts[] = 'Giải thích: '.$explanation;
                }
            }
        } elseif (in_array($type, [LessonType::Video, LessonType::Postcard, LessonType::Document], true)) {
            $summary = $content['description'] ?? $content['summary'] ?? null;
            if (is_string($summary) && trim($summary) !== '') {
                $parts[] = $summary;
            }
        }

        $raw = PromptGuard::sanitizeForIndex(implode("\n\n", $parts));
        if ($raw === '') {
            return null;
        }

        return [
            'source_type' => 'lesson',
            'source_id' => (string) $lesson->id,
            'course_id' => (int) $course->id,
            'section_id' => (int) $section->id,
            'lesson_id' => (int) $lesson->id,
            'title' => (string) $lesson->title,
            'content' => $raw,
            'metadata' => [
                'course_slug' => (string) $course->slug,
                'course_title' => (string) $course->title,
                'section_title' => (string) $section->title,
                'lesson_type' => $type instanceof LessonType ? $type->value : (string) $type,
                'url' => '/courses/'.$course->slug.'/learn/lesson?lesson='.$lesson->id,
            ],
        ];
    }

    /**
     * @return array{source_type: string, source_id: string, course_id: null, section_id: null, lesson_id: null, title: string, content: string, metadata: array<string, mixed>}|null
     */
    private function buildFaqMaterial(string $file): ?array
    {
        $raw = file_get_contents($file);
        if (! is_string($raw) || trim($raw) === '') {
            return null;
        }

        $title = Str::headline(basename($file, '.md'));
        $body = trim($raw);

        if (preg_match('/^#\s+(.+)$/m', $body, $matches) === 1) {
            $title = trim($matches[1]);
            $body = trim(preg_replace('/^#\s+.+$/m', '', $body, 1) ?? $body);
        }

        $body = PromptGuard::sanitizeForIndex($body);
        if ($body === '') {
            return null;
        }

        $slug = Str::slug(basename($file, '.md')) ?: 'faq-'.md5($file);

        return [
            'source_type' => 'faq',
            'source_id' => $slug,
            'course_id' => null,
            'section_id' => null,
            'lesson_id' => null,
            'title' => $title,
            'content' => '# '.$title."\n\n".$body,
            'metadata' => [
                'url' => null,
                'faq_slug' => $slug,
            ],
        ];
    }

    /**
     * @param  list<array{source_type: string, source_id: string, course_id: int|null, section_id: int|null, lesson_id: int|null, title: string, content: string, metadata: array<string, mixed>}>  $materials
     * @return array{embedded: int, embedding_failed: bool}
     */
    private function syncMaterials(array $materials): array
    {
        $embeddingFailed = false;
        $embeddedCount = 0;
        $prepared = [];

        $existing = KnowledgeChunk::query()
            ->whereIn('source_type', array_values(array_unique(array_column($materials, 'source_type'))))
            ->get()
            ->keyBy(static fn (KnowledgeChunk $chunk): string => $chunk->source_type.'|'.$chunk->source_id.'|'.$chunk->chunk_index);

        $embedSignature = $this->embedder->signature();
        $embedDimensions = $this->embedder->dimensions();
        $canEmbed = $this->embedder->isConfigured() && ! $embeddingFailed;

        foreach ($materials as $material) {
            $chunks = $this->chunker->chunk($material['content']);
            if ($chunks === []) {
                continue;
            }

            foreach ($chunks as $index => $chunkText) {
                $hash = hash('sha256', $chunkText);
                $key = $material['source_type'].'|'.$material['source_id'].'|'.$index;
                $previous = $existing->get($key);
                $reuseEmbedding = $previous instanceof KnowledgeChunk
                    && $previous->content_hash === $hash
                    && $previous->embedding_model === $embedSignature
                    && $previous->dimensions === $embedDimensions
                    && is_array($previous->embedding)
                    && $previous->embedding !== [];

                $prepared[] = [
                    'material' => $material,
                    'chunk_index' => $index,
                    'content' => $chunkText,
                    'content_hash' => $hash,
                    'token_count' => (int) ceil(mb_strlen($chunkText) / 4),
                    'embedding' => $reuseEmbedding ? $previous->embedding : null,
                    'needs_embedding' => ! $reuseEmbedding,
                ];
            }
        }

        $needsEmbeddingIndexes = array_keys(array_filter($prepared, static fn (array $item): bool => $item['needs_embedding']));

        if ($canEmbed && $needsEmbeddingIndexes !== []) {
            try {
                $texts = array_map(static fn (int $index): string => $prepared[$index]['content'], $needsEmbeddingIndexes);
                $vectors = $this->embedder->embed($texts);

                foreach ($needsEmbeddingIndexes as $offset => $preparedIndex) {
                    $prepared[$preparedIndex]['embedding'] = $vectors[$offset] ?? null;
                    if (is_array($prepared[$preparedIndex]['embedding'])) {
                        $embeddedCount++;
                    }
                }
            } catch (Throwable $exception) {
                $embeddingFailed = true;
                Log::warning('Knowledge base embedding failed; storing keyword-searchable chunks only.', [
                    'message' => $exception->getMessage(),
                ]);

                foreach ($needsEmbeddingIndexes as $preparedIndex) {
                    $prepared[$preparedIndex]['embedding'] = null;
                }
            }
        }

        $sourceKeys = collect($prepared)
            ->map(static fn (array $item): string => $item['material']['source_type'].'|'.$item['material']['source_id'])
            ->unique()
            ->values();

        DB::transaction(function () use ($prepared, $sourceKeys, $embedSignature, $embedDimensions): void {
            foreach ($sourceKeys as $sourceKey) {
                [$sourceType, $sourceId] = explode('|', $sourceKey, 2);
                KnowledgeChunk::query()
                    ->where('source_type', $sourceType)
                    ->where('source_id', $sourceId)
                    ->delete();
            }

            foreach ($prepared as $item) {
                $material = $item['material'];

                KnowledgeChunk::query()->create([
                    'source_type' => $material['source_type'],
                    'source_id' => $material['source_id'],
                    'course_id' => $material['course_id'],
                    'section_id' => $material['section_id'],
                    'lesson_id' => $material['lesson_id'],
                    'title' => $material['title'],
                    'chunk_index' => $item['chunk_index'],
                    'content' => $item['content'],
                    'embedding' => $item['embedding'],
                    'embedding_model' => is_array($item['embedding']) ? $embedSignature : null,
                    'dimensions' => is_array($item['embedding']) ? $embedDimensions : null,
                    'content_hash' => $item['content_hash'],
                    'token_count' => $item['token_count'],
                    'is_active' => true,
                    'metadata' => $material['metadata'],
                ]);
            }
        });

        return ['embedded' => $embeddedCount, 'embedding_failed' => $embeddingFailed];
    }

    /**
     * @return list<string>
     */
    private function faqFiles(): array
    {
        $files = glob(resource_path('knowledge/*.md')) ?: [];
        sort($files);

        return array_values($files);
    }

    private function isPublishedLesson(Lesson $lesson): bool
    {
        $course = $lesson->section?->course;

        return $course !== null && $this->isPublishedCourse($course);
    }

    private function isPublishedCourse(Course $course): bool
    {
        return $course->is_active && $course->status === 'published';
    }
}
