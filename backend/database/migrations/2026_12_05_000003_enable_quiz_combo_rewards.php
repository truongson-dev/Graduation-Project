<?php

use App\Enums\LessonType;
use App\Models\Lesson;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    public function up(): void
    {
        Lesson::query()->where('type', LessonType::Quiz->value)->each(function (Lesson $lesson): void {
            $content = is_array($lesson->content_json) ? $lesson->content_json : [];
            $content['combo_enabled'] = true;
            $lesson->forceFill(['content_json' => $content])->saveQuietly();
        });
    }

    public function down(): void
    {
        Lesson::query()->where('type', LessonType::Quiz->value)->each(function (Lesson $lesson): void {
            $content = is_array($lesson->content_json) ? $lesson->content_json : [];
            unset($content['combo_enabled']);
            $lesson->forceFill(['content_json' => $content])->saveQuietly();
        });
    }
};
