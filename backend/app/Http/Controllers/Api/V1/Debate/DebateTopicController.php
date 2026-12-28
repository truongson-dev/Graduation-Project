<?php

namespace App\Http\Controllers\Api\V1\Debate;

use App\Http\Controllers\Controller;
use App\Http\Requests\Debate\DebateTopicIndexRequest;
use App\Http\Resources\DebateTopicResource;
use App\Services\Debate\DebateTopicService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DebateTopicController extends Controller
{
    /**
     * List active debate topics from the topic bank.
     */
    public function index(DebateTopicIndexRequest $request, DebateTopicService $service): AnonymousResourceCollection
    {
        return DebateTopicResource::collection($service->paginateForLearner($request->validated()));
    }
}
