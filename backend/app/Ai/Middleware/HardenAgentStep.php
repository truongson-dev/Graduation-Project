<?php

namespace App\Ai\Middleware;

use Closure;
use Laravel\Ai\Messages\MessageRole;
use Laravel\Ai\PendingStep;

class HardenAgentStep
{
    /**
     * Trim conversation history and cap output tokens for every generation step.
     */
    public function handle(PendingStep $step, Closure $next)
    {
        $maxMessages = max(2, (int) config('ai.chat.max_history_messages', 12));
        $messages = $step->messages;

        if (count($messages) > $maxMessages) {
            $messages = array_slice($messages, -$maxMessages);

            while ($messages !== [] && $messages[0]->role !== MessageRole::User) {
                array_shift($messages);
            }

            if ($messages !== []) {
                $step = $step->withMessages($messages);
            }
        }

        $maxTokens = (int) config('ai.chat.max_output_tokens', 1500);
        if ($maxTokens > 0) {
            $step = $step->withMaxTokens($maxTokens);
        }

        return $next($step);
    }
}
