<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('presentation_sessions')) {
            Schema::table('presentation_sessions', function (Blueprint $table): void {
                if (Schema::hasColumn('presentation_sessions', 'reviewed_by_id')) {
                    $table->dropConstrainedForeignId('reviewed_by_id');
                }

                $columns = array_values(array_filter(
                    ['instructor_notes', 'instructor_feedback_at'],
                    static fn (string $column): bool => Schema::hasColumn('presentation_sessions', $column),
                ));

                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('presentation_sessions')) {
            Schema::table('presentation_sessions', function (Blueprint $table): void {
                if (! Schema::hasColumn('presentation_sessions', 'instructor_notes')) {
                    $table->text('instructor_notes')->nullable()->after('actionable_tips');
                }
                if (! Schema::hasColumn('presentation_sessions', 'instructor_feedback_at')) {
                    $table->timestamp('instructor_feedback_at')->nullable()->after('instructor_notes');
                }
                if (! Schema::hasColumn('presentation_sessions', 'reviewed_by_id')) {
                    $table->foreignId('reviewed_by_id')
                        ->nullable()
                        ->after('instructor_feedback_at')
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }
    }
};
