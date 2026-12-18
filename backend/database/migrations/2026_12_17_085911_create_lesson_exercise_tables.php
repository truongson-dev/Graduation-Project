<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('lesson_exercise_attempts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->string('status', 32)->default('in_progress');
            $table->unsignedInteger('total_questions')->default(0);
            $table->unsignedInteger('correct_count')->default(0);
            $table->unsignedInteger('wrong_count')->default(0);
            $table->unsignedInteger('score')->default(0);
            $table->boolean('passed')->default(false);
            $table->foreignId('user_lesson_attempt_id')
                ->nullable()
                ->constrained('user_lesson_attempts')
                ->nullOnDelete();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'lesson_id']);
            $table->index(['lesson_id', 'user_id']);
        });

        Schema::create('lesson_exercise_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('attempt_id')
                ->constrained('lesson_exercise_attempts')
                ->cascadeOnDelete();
            $table->unsignedInteger('question_index');
            $table->json('answer_json')->nullable();
            $table->boolean('is_correct')->default(false);
            $table->boolean('life_consumed')->default(false);
            $table->timestamps();

            $table->unique(['attempt_id', 'question_index']);
        });

        Schema::create('lesson_quiz_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->string('session_id', 64)->default('default');
            $table->unsignedInteger('question_index');
            $table->integer('answer');
            $table->boolean('is_correct')->default(false);
            $table->boolean('life_consumed')->default(false);
            $table->timestamps();

            $table->unique(['user_id', 'lesson_id', 'session_id', 'question_index'], 'lesson_quiz_answers_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lesson_quiz_answers');
        Schema::dropIfExists('lesson_exercise_answers');
        Schema::dropIfExists('lesson_exercise_attempts');
    }
};
