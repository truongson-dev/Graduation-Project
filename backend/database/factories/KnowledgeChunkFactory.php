<?php

namespace Database\Factories;

use App\Models\KnowledgeChunk;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<KnowledgeChunk>
 */
class KnowledgeChunkFactory extends Factory
{
    protected $model = KnowledgeChunk::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $content = fake()->paragraph();

        return [
            'source_type' => 'lesson',
            'source_id' => (string) fake()->numberBetween(1, 1000),
            'title' => fake()->sentence(4),
            'chunk_index' => 0,
            'content' => $content,
            'embedding' => null,
            'embedding_model' => null,
            'dimensions' => null,
            'content_hash' => hash('sha256', $content),
            'token_count' => (int) ceil(Str::wordCount($content) * 1.3),
            'is_active' => true,
            'metadata' => [
                'course_slug' => 'ky-nang-mem',
                'section_title' => 'Giao tiếp',
                'lesson_type' => 'theory',
            ],
        ];
    }
}
