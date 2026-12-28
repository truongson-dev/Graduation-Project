<?php

namespace App\Http\Controllers\Api\V1\Debate;

use App\Http\Controllers\Controller;
use App\Support\DebateConfig;
use Illuminate\Http\JsonResponse;

class DebateConfigController extends Controller
{
    /**
     * Return debate practice configuration, turn script, and judging rubric.
     */
    public function show(): JsonResponse
    {
        return response()->json([
            'data' => DebateConfig::payload(),
        ]);
    }
}
