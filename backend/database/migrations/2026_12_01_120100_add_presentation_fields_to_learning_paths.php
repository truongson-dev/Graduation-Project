<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('learning_paths', function (Blueprint $table): void {
            $table->string('cover_image_url')->nullable();
            $table->string('audience')->nullable();
            $table->string('level')->nullable();
            $table->string('duration')->nullable();
            $table->text('objectives')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('learning_paths', function (Blueprint $table): void {
            $table->dropColumn(['cover_image_url', 'audience', 'level', 'duration', 'objectives']);
        });
    }
};
