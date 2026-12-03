<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('learning_paths', function (Blueprint $table): void {
            if (! Schema::hasColumn('learning_paths', 'subtitle')) {
                $table->string('subtitle')->nullable()->after('title');
            }
            if (! Schema::hasColumn('learning_paths', 'icon')) {
                $table->string('icon')->default('chat_bubble')->after('slug');
            }
            if (! Schema::hasColumn('learning_paths', 'status')) {
                $table->string('status')->default('published')->after('sort_order');
            }
            if (Schema::hasColumn('learning_paths', 'lessons')) {
                $table->dropColumn('lessons');
            }
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->string('password')->nullable()->change();
        });

        if (DB::getDriverName() === 'mysql' && ! Schema::hasForeignKey('agent_conversation_messages', 'fk_agent_messages_conversation')) {
            Schema::table('agent_conversation_messages', function (Blueprint $table): void {
                $table->foreign('conversation_id', 'fk_agent_messages_conversation')
                    ->references('id')
                    ->on('agent_conversations')
                    ->cascadeOnDelete();
            });
        }

        $this->addIndexIfMissing('user_daily_streaks', 'idx_streaks_date_user_xp', ['date', 'user_id', 'xp_earned']);
        $this->addIndexIfMissing('user_lesson_progress', 'idx_progress_user_status', ['user_id', 'status']);
        $this->addUniqueIfMissing('user_lesson_attempts', 'uq_user_lesson_attempt_number', ['user_id', 'lesson_id', 'attempt_number']);
        $this->addIndexIfMissing('presentation_sessions', 'idx_presentations_created_at', ['created_at']);
        $this->addIndexIfMissing('auth_refresh_tokens', 'idx_refresh_user_family_revoked', ['user_id', 'family_id', 'revoked_at']);
        $this->addIndexIfMissing('community_posts', 'idx_community_parent_visible', ['parent_id', 'status', 'is_hidden_by_author', 'deleted_at', 'likes_count', 'id']);
        $this->addIndexIfMissing('community_posts', 'idx_community_repost_user', ['user_id', 'repost_of_id', 'status', 'deleted_at']);
        $this->addIndexIfMissing('community_posts', 'idx_community_feed_latest', ['depth', 'status', 'created_at', 'id']);
    }

    public function down(): void
    {
        $this->dropIndexIfPresent('community_posts', 'idx_community_feed_latest');
        $this->dropIndexIfPresent('community_posts', 'idx_community_repost_user');
        $this->dropIndexIfPresent('community_posts', 'idx_community_parent_visible');
        $this->dropIndexIfPresent('auth_refresh_tokens', 'idx_refresh_user_family_revoked');
        $this->dropIndexIfPresent('presentation_sessions', 'idx_presentations_created_at');
        $this->dropIndexIfPresent('user_lesson_attempts', 'uq_user_lesson_attempt_number');
        $this->dropIndexIfPresent('user_lesson_progress', 'idx_progress_user_status');
        $this->dropIndexIfPresent('user_daily_streaks', 'idx_streaks_date_user_xp');

        if (DB::getDriverName() === 'mysql' && Schema::hasForeignKey('agent_conversation_messages', 'fk_agent_messages_conversation')) {
            Schema::table('agent_conversation_messages', function (Blueprint $table): void {
                $table->dropForeign('fk_agent_messages_conversation');
            });
        }
    }

    /** @param list<string> $columns */
    private function addIndexIfMissing(string $table, string $indexName, array $columns): void
    {
        if (! Schema::hasIndex($table, $indexName)) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->index($columns, $indexName));
        }
    }

    /** @param list<string> $columns */
    private function addUniqueIfMissing(string $table, string $indexName, array $columns): void
    {
        if (! Schema::hasIndex($table, $indexName)) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->unique($columns, $indexName));
        }
    }

    private function dropIndexIfPresent(string $table, string $indexName): void
    {
        if (Schema::hasIndex($table, $indexName)) {
            Schema::table($table, fn (Blueprint $blueprint) => $blueprint->dropIndex($indexName));
        }
    }
};
