<?php

/**
 * SoftSkill AI - Cron Web Worker
 * Chạy Queue và Scheduler của Laravel thông qua HTTP Request (Web Context)
 * Giải quyết triệt để 100% các vấn đề socket/CLI trên hosting cPanel.
 */

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\Console\Output\BufferedOutput;

if (! defined('LARAVEL_START')) {
    define('LARAVEL_START', microtime(true));
}

$backendPath = dirname(__DIR__);

if (! file_exists($backendPath.'/vendor/autoload.php')) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['status' => 'error', 'message' => 'Application dependencies not installed.']);
    exit;
}

require $backendPath.'/vendor/autoload.php';
$app = require_once $backendPath.'/bootstrap/app.php';

$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

$secret = config('app.cron_secret');
$providedSecret = (string) ($_SERVER['HTTP_X_CRON_SECRET'] ?? '');

if (blank($secret) || ! is_string($secret) || ! hash_equals($secret, $providedSecret)) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Forbidden: Invalid secret key']);
    exit;
}

// Tăng thời gian thực thi để đủ thời gian gọi AI chấm bài
@ini_set('memory_limit', '512M');
@set_time_limit(300);
ignore_user_abort(true);

$results = [
    'time' => date('Y-m-d H:i:s'),
    'queue' => '',
    'schedule' => '',
];

try {
    $executed = Cache::lock('cron-worker-lock', 300)->get(function () use ($kernel, &$results): bool {
        // 1. Chạy Queue Worker: lấy bài thuyết trình và phiên tranh biện đang chờ để AI chấm điểm
        $queueOutput = new BufferedOutput;
        $kernel->call('queue:work', [
            '--queue' => 'presentations,debates,default',
            '--stop-when-empty' => true,
            '--timeout' => 200,
            '--tries' => 3,
        ], $queueOutput);
        $results['queue'] = trim($queueOutput->fetch()) ?: 'Không có job nào đang chờ trong hàng đợi.';

        // 2. Chạy Scheduler định kỳ của Laravel
        $schedOutput = new BufferedOutput;
        $kernel->call('schedule:run', [], $schedOutput);
        $results['schedule'] = trim($schedOutput->fetch()) ?: 'Không có tác vụ định kỳ cần chạy.';

        return true;
    });

    header('Content-Type: application/json; charset=utf-8');

    if (! $executed) {
        echo json_encode([
            'status' => 'skipped',
            'message' => 'Cron worker is already running.',
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        exit;
    }

    echo json_encode(['status' => 'success', 'data' => $results], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');

    $payload = [
        'status' => 'error',
        'message' => $app->hasDebugModeEnabled() ? $e->getMessage() : 'Internal server error',
    ];

    if ($app->hasDebugModeEnabled()) {
        $payload['file'] = $e->getFile().':'.$e->getLine();
    }

    echo json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
}
