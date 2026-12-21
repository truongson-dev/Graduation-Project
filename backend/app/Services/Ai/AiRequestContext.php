<?php

namespace App\Services\Ai;

use Illuminate\Support\Str;

class AiRequestContext
{
    private ?string $requestId = null;

    private ?string $feature = null;

    private ?int $userId = null;

    /**
     * Start a new AI request trace, grouping all calls made during this action.
     */
    public function start(string $feature, ?int $userId = null): string
    {
        $this->requestId = (string) Str::uuid();
        $this->feature = $feature;
        $this->userId = $userId;

        return $this->requestId;
    }

    /**
     * Get the current request trace ID, if any.
     */
    public function requestId(): ?string
    {
        return $this->requestId;
    }

    /**
     * Get the current business feature name, if any.
     */
    public function feature(): ?string
    {
        return $this->feature;
    }

    /**
     * Get the current user ID, if any.
     */
    public function userId(): ?int
    {
        return $this->userId;
    }

    /**
     * Clear the current trace.
     */
    public function reset(): void
    {
        $this->requestId = null;
        $this->feature = null;
        $this->userId = null;
    }
}
