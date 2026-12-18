<?php

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\KnowledgeChunk;
use App\Services\Ai\Rag\KnowledgeIndexer;
use App\Services\Ai\Rag\TextChunker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Ai\Embeddings;

uses(RefreshDatabase::class);

beforeEach(function () {
    config([
        'ai.rag.embedding.provider' => null,
        'ai.rag.embedding.model' => null,
        'ai.rag.auto_index' => false,
    ]);
});

it('splits long text into bounded overlapping chunks', function () {
    $chunker = new TextChunker;
    $paragraphs = [];

    foreach (range(1, 8) as $index) {
        $paragraphs[] = "Đoạn văn số {$index}. ".str_repeat('Nội dung kỹ năng mềm hữu ích. ', 8);
    }

    $chunks = $chunker->chunk(implode("\n\n", $paragraphs), maxChars: 300, overlap: 40);

    expect($chunks)->not->toBeEmpty();

    foreach ($chunks as $chunk) {
        expect(mb_strlen($chunk))->toBeLessThanOrEqual(360);
    }

    expect(count($chunks))->toBeGreaterThan(1);
});

it('indexes published lessons and FAQ while skipping unpublished lessons and answer keys', function () {
    $course = Course::create([
        'title' => 'Kỹ năng giao tiếp',
        'slug' => 'ky-nang-giao-tiep-index',
        'status' => 'published',
        'is_active' => true,
    ]);
    $section = $course->sections()->create(['title' => 'Chương 1', 'sort_order' => 1]);

    $theory = $section->lessons()->create([
        'title' => 'Lý thuyết PREP',
        'type' => LessonType::Theory,
        'content_json' => [
            'markdown' => "## Mô hình PREP\n\n**Point** nêu ý chính.\u{200B}\n\n<script>alert(1)</script>",
            'review_game' => [[
                'type' => 'choice',
                'question' => 'Câu hỏi bài tập bí mật XYZ',
                'options' => ['A', 'B'],
                'correct' => 0,
            ]],
        ],
    ]);

    $quiz = $section->lessons()->create([
        'title' => 'Trắc nghiệm giao tiếp',
        'type' => LessonType::Quiz,
        'content_json' => [
            'questions' => [[
                'text' => 'Khi nào nên dùng PREP?',
                'options' => ['Khi cần trả lời ngắn gọn', 'Khi viết code'],
                'correct' => 0,
                'explanation' => 'PREP giúp trả lời có cấu trúc và thuyết phục.',
            ]],
        ],
    ]);

    $draftCourse = Course::create([
        'title' => 'Khóa nháp',
        'slug' => 'khoa-nhap',
        'status' => 'draft',
        'is_active' => true,
    ]);
    $draftSection = $draftCourse->sections()->create(['title' => 'Nháp', 'sort_order' => 1]);
    $draftSection->lessons()->create([
        'title' => 'Bài nháp bí mật',
        'type' => LessonType::Theory,
        'content_json' => ['markdown' => 'Không được index nội dung này.'],
    ]);

    $stats = app(KnowledgeIndexer::class)->indexAll();

    expect($stats['sources'])->toBeGreaterThanOrEqual(4);

    $chunks = KnowledgeChunk::query()->get();
    $contents = $chunks->pluck('content')->implode("\n");

    expect($contents)
        ->toContain('Mô hình PREP')
        ->toContain('PREP giúp trả lời có cấu trúc')
        ->not->toContain('Câu hỏi bài tập bí mật XYZ')
        ->not->toContain('Bài nháp bí mật')
        ->not->toContain('<script>')
        ->not->toContain("\u{200B}");

    expect($chunks->where('source_type', 'faq'))->not->toBeEmpty();

    // Unpublishing removes the lesson chunks on re-index.
    $course->update(['is_active' => false]);
    app(KnowledgeIndexer::class)->indexLesson($theory->id);

    expect(KnowledgeChunk::query()->where('lesson_id', $theory->id)->count())->toBe(0)
        ->and(KnowledgeChunk::query()->where('lesson_id', $quiz->id)->count())->toBe(1);
});

it('reindexes only the changed lesson and removes chunks when it is deleted', function () {
    $course = Course::create([
        'title' => 'Khóa học',
        'slug' => 'khoa-hoc-reindex',
        'status' => 'published',
        'is_active' => true,
    ]);
    $section = $course->sections()->create(['title' => 'Chương', 'sort_order' => 1]);
    $lesson = $section->lessons()->create([
        'title' => 'Bài học cũ',
        'type' => LessonType::Theory,
        'content_json' => ['markdown' => 'Nội dung cũ về lắng nghe.'],
    ]);

    $indexer = app(KnowledgeIndexer::class);
    $indexer->indexLesson($lesson->id);

    expect(KnowledgeChunk::query()->where('lesson_id', $lesson->id)->value('content'))
        ->toContain('Nội dung cũ');

    $indexer->indexLesson($lesson->id);
    expect(KnowledgeChunk::query()->where('lesson_id', $lesson->id)->count())->toBe(1);

    $lesson->delete();
    $indexer->indexLesson($lesson->id);

    expect(KnowledgeChunk::query()->where('lesson_id', $lesson->id)->count())->toBe(0);
});

it('stores embeddings from the Laravel AI SDK when an embedding provider is configured', function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.rag.embedding.provider' => 'gemini',
        'ai.rag.embedding.model' => 'test-embedding',
        'ai.rag.embedding.dimensions' => 2,
    ]);

    Embeddings::fake([[[1.0, 0.0]]]);

    $course = Course::create([
        'title' => 'Khóa embedding',
        'slug' => 'khoa-embedding',
        'status' => 'published',
        'is_active' => true,
    ]);
    $section = $course->sections()->create(['title' => 'Chương', 'sort_order' => 1]);
    $lesson = $section->lessons()->create([
        'title' => 'Bài embedding',
        'type' => LessonType::Theory,
        'content_json' => ['markdown' => 'Nội dung ngắn để tạo một embedding.'],
    ]);

    app(KnowledgeIndexer::class)->indexLesson($lesson->id);

    $chunk = KnowledgeChunk::query()->where('lesson_id', $lesson->id)->first();

    expect($chunk)->not->toBeNull()
        ->and(array_map('floatval', $chunk->embedding ?? []))->toBe([1.0, 0.0])
        ->and($chunk->embedding_model)->toBe('gemini:test-embedding')
        ->and($chunk->dimensions)->toBe(2);
});

it('runs the rag:index artisan command successfully', function () {
    $this->artisan('rag:index')
        ->expectsOutputToContain('Đã đánh chỉ mục')
        ->assertSuccessful();
});
