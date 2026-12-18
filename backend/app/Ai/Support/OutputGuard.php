<?php

namespace App\Ai\Support;

class OutputGuard
{
    /**
     * Filter a generated text delta before it is streamed to the browser.
     */
    public static function filterDelta(string $text): string
    {
        $canary = (string) config('ai.chat.canary', '');

        if ($canary !== '') {
            $text = str_ireplace($canary, '', $text);
        }

        $text = preg_replace('#<script\b[^>]*>.*?</script>#is', '', $text) ?? $text;
        $text = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text) ?? $text;

        return $text;
    }

    /**
     * Filter all string values that may carry generated text in an SSE payload.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function filterEventPayload(array $payload): array
    {
        foreach (['delta', 'text'] as $key) {
            if (isset($payload[$key]) && is_string($payload[$key])) {
                $payload[$key] = self::filterDelta($payload[$key]);
            }
        }

        return $payload;
    }
}
