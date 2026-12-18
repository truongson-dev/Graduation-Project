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
        Schema::create('knowledge_chunks', function (Blueprint $table): void {
            $table->id();
            $table->string('source_type', 32)->index();
            $table->string('source_id', 64)->index();
            $table->unsignedBigInteger('course_id')->nullable()->index();
            $table->unsignedBigInteger('section_id')->nullable()->index();
            $table->unsignedBigInteger('lesson_id')->nullable()->index();
            $table->string('title');
            $table->unsignedInteger('chunk_index')->default(0);
            $table->longText('content');
            $table->longText('embedding')->nullable();
            $table->string('embedding_model', 120)->nullable();
            $table->unsignedInteger('dimensions')->nullable();
            $table->string('content_hash', 64)->index();
            $table->unsignedInteger('token_count')->default(0);
            $table->boolean('is_active')->default(true)->index();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->unique(['source_type', 'source_id', 'chunk_index'], 'knowledge_chunks_source_chunk_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('knowledge_chunks');
    }
};
