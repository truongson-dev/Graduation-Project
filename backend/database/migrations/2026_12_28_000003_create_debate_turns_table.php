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
        Schema::create('debate_turns', function (Blueprint $table): void {
            $table->id();
            $table->foreignUuid('debate_session_id')->constrained('debate_sessions')->cascadeOnDelete();
            $table->unsignedTinyInteger('turn_index');
            $table->string('phase', 20);
            $table->string('side', 3);
            $table->string('speaker', 10);
            $table->longText('content')->nullable();
            $table->string('status', 20)->default('pending');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('deadline_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->boolean('was_overtime')->default(false);
            $table->json('moderation_flags')->nullable();
            $table->string('model', 100)->nullable();
            $table->unsignedInteger('latency_ms')->nullable();
            $table->text('error_message')->nullable();
            $table->timestamps();

            $table->unique(['debate_session_id', 'turn_index']);
            $table->index(['debate_session_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('debate_turns');
    }
};
