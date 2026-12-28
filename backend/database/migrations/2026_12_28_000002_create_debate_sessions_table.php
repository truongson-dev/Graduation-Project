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
        Schema::create('debate_sessions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('topic_id')->nullable()->constrained('debate_topics')->nullOnDelete();
            $table->text('topic_text');
            $table->string('topic_source', 10);
            $table->string('language', 2);
            $table->string('learner_side', 3);
            $table->string('input_mode', 10)->default('text');
            $table->string('status', 20)->default('preparing');
            $table->unsignedTinyInteger('current_turn_index')->default(0);
            $table->timestamp('prep_ends_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('last_activity_at')->nullable();
            $table->timestamp('judging_started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedTinyInteger('overall_score')->nullable();
            $table->string('score_band', 50)->nullable();
            $table->unsignedTinyInteger('logic_structure_score')->nullable();
            $table->unsignedTinyInteger('evidence_score')->nullable();
            $table->unsignedTinyInteger('rebuttal_score')->nullable();
            $table->unsignedTinyInteger('expression_score')->nullable();
            $table->json('strengths')->nullable();
            $table->json('improvements')->nullable();
            $table->json('actionable_tips')->nullable();
            $table->json('report_json')->nullable();
            $table->string('rubric_version', 50)->nullable();
            $table->string('prompt_version', 50)->nullable();
            $table->string('judge_model', 100)->nullable();
            $table->unsignedSmallInteger('xp_awarded')->default(0);
            $table->timestamp('xp_awarded_at')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index(['language', 'created_at']);
            $table->index('overall_score');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('debate_sessions');
    }
};
