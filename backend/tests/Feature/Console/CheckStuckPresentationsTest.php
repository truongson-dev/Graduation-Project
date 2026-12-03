<?php

use App\Models\AuthRefreshToken;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

/**
 * Execute public/cron-worker.php in an isolated PHP CLI subprocess and capture status + JSON output.
 *
 * @param  array<string, string>  $env
 * @param  array<string, string>  $server
 * @param  array<string, string>  $get
 * @return array{status: int, json: array<string, mixed>, raw: string}
 */
function runCronWorker(array $env = [], array $server = [], array $get = []): array
{
    $scriptPath = var_export(base_path('public/cron-worker.php'), true);
    $serverCode = var_export($server, true);
    $getCode = var_export($get, true);

    $bootstrapCode = <<<PHP
register_shutdown_function(static function (): void {
    fwrite(STDERR, "\\n__HTTP_STATUS__:" . http_response_code());
});
foreach ({$serverCode} as \$k => \$v) {
    \$_SERVER[\$k] = \$v;
}
foreach ({$getCode} as \$k => \$v) {
    \$_GET[\$k] = \$v;
}
require {$scriptPath};
PHP;

    $baseEnv = [
        'APP_ENV' => 'testing',
        'APP_DEBUG' => 'false',
        'APP_KEY' => config('app.key'),
        'DB_CONNECTION' => 'sqlite',
        'DB_DATABASE' => ':memory:',
        'CACHE_STORE' => 'array',
        'QUEUE_CONNECTION' => 'sync',
        'SESSION_DRIVER' => 'array',
        'CRON_WORKER_SECRET' => '',
    ];

    $process = new Process(
        [PHP_BINARY, '-r', $bootstrapCode],
        base_path(),
        array_merge($baseEnv, $env),
    );
    $process->run();

    $stderr = $process->getErrorOutput();
    $status = 200;
    if (preg_match('/__HTTP_STATUS__:(\d+)/', $stderr, $matches) === 1) {
        $status = (int) $matches[1];
    }

    $stdout = trim($process->getOutput());
    $decoded = json_decode($stdout, true);

    return [
        'status' => $status,
        'json' => is_array($decoded) ? $decoded : [],
        'raw' => $stdout,
    ];
}

it('marks only still-processing sessions as failed and enforces minimum 10 minutes threshold', function () {
    $user = User::factory()->create();

    $stuck = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'status' => 'processing',
        'title' => 'Stuck',
        'started_processing_at' => now()->subMinutes(15),
    ]);

    $recentProcessing = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'status' => 'processing',
        'title' => 'Recent',
        'started_processing_at' => now()->subMinutes(5),
    ]);

    $nullStartedOld = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'status' => 'processing',
        'title' => 'Legacy Null Started',
        'started_processing_at' => null,
    ]);
    PresentationSession::whereKey($nullStartedOld->id)->update([
        'created_at' => now()->subMinutes(15),
    ]);

    $completed = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'status' => 'completed',
        'title' => 'Done',
        'started_processing_at' => now()->subMinutes(15),
    ]);

    Artisan::call('presentation:check-stuck', ['--minutes' => 1]);

    expect($stuck->fresh()->status)->toBe('failed')
        ->and($nullStartedOld->fresh()->status)->toBe('failed')
        ->and($recentProcessing->fresh()->status)->toBe('processing')
        ->and($completed->fresh()->status)->toBe('completed');
});

it('prunes expired and old revoked refresh tokens and expired sessions', function () {
    $user = User::factory()->create();

    AuthRefreshToken::create([
        'user_id' => $user->id,
        'family_id' => (string) Str::uuid(),
        'device_name' => 'expired',
        'token_hash' => hash('sha256', 'expired-token'),
        'expires_at' => now()->subDay(),
    ]);

    AuthRefreshToken::create([
        'user_id' => $user->id,
        'family_id' => (string) Str::uuid(),
        'device_name' => 'old-revoked',
        'token_hash' => hash('sha256', 'old-revoked-token'),
        'expires_at' => now()->addDays(10),
        'revoked_at' => now()->subDays(8),
    ]);

    $activeToken = AuthRefreshToken::create([
        'user_id' => $user->id,
        'family_id' => (string) Str::uuid(),
        'device_name' => 'active',
        'token_hash' => hash('sha256', 'active-token'),
        'expires_at' => now()->addDays(10),
    ]);

    $recentRevokedToken = AuthRefreshToken::create([
        'user_id' => $user->id,
        'family_id' => (string) Str::uuid(),
        'device_name' => 'recent-revoked',
        'token_hash' => hash('sha256', 'recent-revoked-token'),
        'expires_at' => now()->addDays(10),
        'revoked_at' => now()->subDays(2),
    ]);

    $lifetimeSeconds = (int) config('session.lifetime', 120) * 60;
    DB::table(config('session.table', 'sessions'))->insert([
        [
            'id' => 'expired-session',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'test',
            'payload' => base64_encode('expired'),
            'last_activity' => now()->timestamp - $lifetimeSeconds - 60,
        ],
        [
            'id' => 'active-session',
            'user_id' => $user->id,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'test',
            'payload' => base64_encode('active'),
            'last_activity' => now()->timestamp,
        ],
    ]);

    Artisan::call('auth:prune-expired');

    expect(AuthRefreshToken::pluck('id')->all())
        ->toEqualCanonicalizing([$activeToken->id, $recentRevokedToken->id])
        ->and(DB::table(config('session.table', 'sessions'))->pluck('id')->all())
        ->toBe(['active-session']);
});

it('rejects cron-worker requests when secret is blank or missing from header', function () {
    $blankSecret = runCronWorker(
        env: ['CRON_WORKER_SECRET' => ''],
        server: ['HTTP_X_CRON_SECRET' => ''],
    );

    $queryOnlyOldSecret = runCronWorker(
        env: ['CRON_WORKER_SECRET' => 'super-secret-cron-value'],
        get: ['key' => 'softskill_cron_2026'],
    );

    $queryOnlyMatchingSecret = runCronWorker(
        env: ['CRON_WORKER_SECRET' => 'super-secret-cron-value'],
        get: ['key' => 'super-secret-cron-value'],
    );

    $wrongHeaderSecret = runCronWorker(
        env: ['CRON_WORKER_SECRET' => 'super-secret-cron-value'],
        server: ['HTTP_X_CRON_SECRET' => 'wrong-secret'],
    );

    expect($blankSecret['status'])->toBe(403)
        ->and($queryOnlyOldSecret['status'])->toBe(403)
        ->and($queryOnlyMatchingSecret['status'])->toBe(403)
        ->and($wrongHeaderSecret['status'])->toBe(403);
});

it('skips cron-worker execution when cache lock is already held and hides exception details in non-debug mode', function () {
    $lock = Cache::store('file')->lock('cron-worker-lock', 300);
    expect($lock->get())->toBeTrue();

    try {
        $lockedResult = runCronWorker(
            env: [
                'CRON_WORKER_SECRET' => 'super-secret-cron-value',
                'CACHE_STORE' => 'file',
            ],
            server: ['HTTP_X_CRON_SECRET' => 'super-secret-cron-value'],
        );
    } finally {
        $lock->release();
    }

    $hiddenErrorResult = runCronWorker(
        env: [
            'CRON_WORKER_SECRET' => 'super-secret-cron-value',
            'APP_DEBUG' => 'false',
            'CACHE_STORE' => 'database',
            'QUEUE_CONNECTION' => 'sync',
        ],
        server: ['HTTP_X_CRON_SECRET' => 'super-secret-cron-value'],
    );

    $debugErrorResult = runCronWorker(
        env: [
            'CRON_WORKER_SECRET' => 'super-secret-cron-value',
            'APP_DEBUG' => 'true',
            'CACHE_STORE' => 'database',
            'QUEUE_CONNECTION' => 'sync',
        ],
        server: ['HTTP_X_CRON_SECRET' => 'super-secret-cron-value'],
    );

    expect($lockedResult['status'])->toBe(200)
        ->and($lockedResult['json']['status'] ?? null)->toBe('skipped')
        ->and($hiddenErrorResult['status'])->toBe(500)
        ->and($hiddenErrorResult['json']['status'] ?? null)->toBe('error')
        ->and($hiddenErrorResult['json'])->not->toHaveKey('file')
        ->and($hiddenErrorResult['json']['message'] ?? null)->toBe('Internal server error')
        ->and($debugErrorResult['status'])->toBe(500)
        ->and($debugErrorResult['json']['status'] ?? null)->toBe('error')
        ->and($debugErrorResult['json'])->toHaveKey('file')
        ->and((string) ($debugErrorResult['json']['message'] ?? ''))->toContain('cache_locks');
});

it('executes cron-worker when secret matches and lock is available', function () {
    $result = runCronWorker(
        env: [
            'CRON_WORKER_SECRET' => 'super-secret-cron-value',
            'CACHE_STORE' => 'array',
            'QUEUE_CONNECTION' => 'sync',
        ],
        server: ['HTTP_X_CRON_SECRET' => 'super-secret-cron-value'],
    );

    expect($result['status'])->toBe(200)
        ->and($result['json']['status'] ?? null)->toBe('success')
        ->and($result['json']['data'] ?? null)->toHaveKeys(['time', 'queue', 'schedule']);
});
