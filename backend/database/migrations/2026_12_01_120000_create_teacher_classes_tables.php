<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('teacher_classes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('teacher_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('code')->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });
        Schema::create('teacher_class_user', function (Blueprint $table): void {
            $table->foreignId('teacher_class_id')->constrained('teacher_classes')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();
            $table->primary(['teacher_class_id', 'user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('teacher_class_user');
        Schema::dropIfExists('teacher_classes');
    }
};
