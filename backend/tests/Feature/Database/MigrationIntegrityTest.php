<?php

use Illuminate\Database\Schema\Grammars\MySqlGrammar;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;

it('places reviewed_by_id after instructor_feedback_at before constrained', function () {
    $columns = Schema::getColumnListing('presentation_sessions');

    expect($columns)->toContain('reviewed_by_id');
    expect(array_search('reviewed_by_id', $columns, true))
        ->toBeGreaterThan(array_search('instructor_feedback_at', $columns, true));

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
