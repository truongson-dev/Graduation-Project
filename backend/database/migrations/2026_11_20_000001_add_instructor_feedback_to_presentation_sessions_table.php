<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('presentation_sessions', function (Blueprint $table): void {
            $table->text('instructor_notes')->nullable()->after('actionable_tips');
            $table->timestamp('instructor_feedback_at')->nullable()->after('instructor_notes');
            $table->foreignId('reviewed_by_id')
                ->nullable()
                ->after('instructor_feedback_at')
                ->constrained('users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('presentation_sessions', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('reviewed_by_id');
            $table->dropColumn(['instructor_notes', 'instructor_feedback_at']);
        });
    }
};
