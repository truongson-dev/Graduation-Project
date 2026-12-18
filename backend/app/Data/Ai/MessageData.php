<?php

namespace App\Data\Ai;

use Laravel\Ai\Storage\StoredMessage;
use Spatie\LaravelData\Data;

class MessageData extends Data
{
    /**
     * @param  list<array{id: int, type: string, title: string, url: string|null, snippet: string|null}>  $sources
     * @param  list<array{id: int, type: string, payload: array<string, mixed>}>  $artifacts
     */
    public function __construct(
        public string $id,
        public string $role,
        public string $content,
        public string $status,
        public ?string $created_at,
        public array $sources = [],
        public array $artifacts = [],
    ) {}

    /**
     * @param  list<array{id: int, type: string, title: string, url: string|null, snippet: string|null}>  $sources
     * @param  list<array{id: int, type: string, payload: array<string, mixed>}>  $artifacts
     */
    public static function fromStoredMessage(StoredMessage $message, array $sources = [], array $artifacts = []): self
    {
        return new self(
            id: $message->id,
            role: $message->role,
            content: $message->content,
            status: $message->status->value,
            created_at: $message->createdAt?->toIso8601String(),
            sources: $sources,
            artifacts: $artifacts,
        );
    }
}
