<?php

use App\Ai\Middleware\HardenAgentStep;
use Laravel\Ai\Messages\Message;
use Laravel\Ai\Messages\MessageRole;
use Laravel\Ai\PendingStep;
use Laravel\Ai\Responses\Data\TextUsage;

it('trims old conversation history and caps output tokens', function () {
    config([
        'ai.chat.max_history_messages' => 4,
        'ai.chat.max_output_tokens' => 321,
    ]);

    $messages = [];
    foreach (range(1, 10) as $index) {
        $messages[] = new Message($index % 2 === 1 ? MessageRole::User : MessageRole::Assistant, "Tin nhắn {$index}");
    }

    $step = new PendingStep(
        number: 0,
        isFinalStep: true,
        provider: 'gemini',
        model: 'test-model',
        instructions: 'Test instructions',
        messages: $messages,
        tools: [],
        schema: null,
        options: null,
        steps: [],
        usage: new TextUsage,
    );

    $result = (new HardenAgentStep)->handle($step, static fn (PendingStep $next): PendingStep => $next);

    expect($result->messages)->toHaveCount(4)
        ->and($result->messages[0]->role)->toBe(MessageRole::User)
        ->and($result->messages[0]->content)->toBe('Tin nhắn 7')
        ->and($result->options?->maxTokens)->toBe(321);
});
