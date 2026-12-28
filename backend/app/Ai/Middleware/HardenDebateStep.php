<?php

namespace App\Ai\Middleware;

use Closure;
use Laravel\Ai\Messages\MessageRole;
use Laravel\Ai\PendingStep;

class HardenDebateStep
{
    /**
     * Trim debate history and cap opponent output tokens for every generation step.
     */
    public function handle(PendingStep $step, Closure $next): mixed
    {
        $maxMessages = max(2, (int) config('ai.debate.max_history_messages', 6));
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

        $maxTokens = (int) config('ai.debate.opponent_max_output_tokens', 450);

        if ($maxTokens > 0) {
            $step = $step->withMaxTokens($maxTokens);
        }

        return $next($step);
    }
}
