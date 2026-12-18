<?php

use Illuminate\Database\Schema\Grammars\MySqlGrammar;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;

it('drops legacy instructor feedback columns from presentation_sessions', function () {
    $columns = Schema::getColumnListing('presentation_sessions');

    expect($columns)->not->toContain('instructor_notes')
        ->and($columns)->not->toContain('instructor_feedback_at')
        ->and($columns)->not->toContain('reviewed_by_id');

    $connection = Schema::getConnection();
    $originalGrammar = $connection->getSchemaGrammar();
    $connection->setSchemaGrammar(new MySqlGrammar($connection));

    try {
        $migration = require database_path('migrations/2026_11_20_000001_add_instructor_feedback_to_presentation_sessions_table.php');
        $queries = $connection->pretend(fn () => $migration->up());
    } finally {
        $connection->setSchemaGrammar($originalGrammar);
    }

    $sql = implode("\n", array_column($queries, 'query'));
    expect($sql)->toContain('`reviewed_by_id` bigint unsigned null after `instructor_feedback_at`');
});

it('rolls back media and user status migrations cleanly', function () {
    Artisan::call('migrate:rollback');
    expect(Schema::hasTable('media'))->toBeFalse();
    expect(Schema::hasColumn('users', 'status'))->toBeFalse();

    Artisan::call('migrate');
    expect(Schema::hasTable('media'))->toBeTrue();
    expect(Schema::hasColumn('users', 'status'))->toBeTrue();
});
