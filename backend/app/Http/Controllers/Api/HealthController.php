<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class HealthController extends Controller
{
    /**
     * Return application health check status.
     *
     * @response array{status: string, app: string, time: string}
     */
    public function __invoke(): JsonResponse
    {
        $appName = config('app.name');

        return response()->json([
            'status' => 'ok',
            'app' => is_string($appName) ? $appName : 'SoftSkill AI',
            'time' => now()->toIso8601String(),
        ]);
    }
}
