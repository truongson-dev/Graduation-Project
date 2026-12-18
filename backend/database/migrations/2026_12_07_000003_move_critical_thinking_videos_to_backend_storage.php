<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Point seeded video lessons from frontend /videos/... to backend /storage/videos/...
     */
    public function up(): void
    {
        $this->rewriteVideoUrlPrefix('/videos/', '/storage/videos/');
    }

    public function down(): void
    {
        $this->rewriteVideoUrlPrefix('/storage/videos/', '/videos/');
    }

    private function rewriteVideoUrlPrefix(string $fromPrefix, string $toPrefix): void
    {
        DB::table('lessons')
            ->where('type', 'video')
            ->select(['id', 'content_json'])
            ->orderBy('id')
            ->chunkById(100, function ($lessons) use ($fromPrefix, $toPrefix): void {
                foreach ($lessons as $lesson) {
                    if (! is_string($lesson->content_json) || $lesson->content_json === '') {
                        continue;
                    }

                    $content = json_decode($lesson->content_json, true);
                    if (! is_array($content) || ! is_string($content['url'] ?? null)) {
                        continue;
                    }

                    if (! str_starts_with($content['url'], $fromPrefix)) {
                        continue;
                    }

                    $content['url'] = $toPrefix.substr($content['url'], strlen($fromPrefix));

                    DB::table('lessons')
                        ->where('id', $lesson->id)
                        ->update([
                            'content_json' => json_encode($content, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                            'updated_at' => now(),
                        ]);
                }
            });
    }
};
