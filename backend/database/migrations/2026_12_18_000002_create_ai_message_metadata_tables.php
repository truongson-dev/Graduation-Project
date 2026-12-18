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
        Schema::create('ai_message_sources', function (Blueprint $table): void {
            $table->id();
            $table->string('conversation_id', 64)->nullable()->index();
            $table->string('assistant_message_id', 64)->nullable()->index();
            $table->string('source_type', 32);
            $table->string('source_id', 64)->nullable();
            $table->string('title');
            $table->string('url', 500)->nullable();
            $table->text('snippet')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index(['assistant_message_id', 'position'], 'ai_message_sources_message_position_idx');
        });

        Schema::create('ai_message_artifacts', function (Blueprint $table): void {
            $table->id();
            $table->string('conversation_id', 64)->nullable()->index();
            $table->string('assistant_message_id', 64)->nullable()->index();
            $table->string('type', 48);
            $table->longText('payload');
            $table->unsignedSmallInteger('position')->default(0);
            $table->timestamps();

            $table->index(['assistant_message_id', 'position'], 'ai_message_artifacts_message_position_idx');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_message_artifacts');
        Schema::dropIfExists('ai_message_sources');
    }
};
