<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAiConfigured
{
    /**
     * Provider drivers that authenticate without a static API key (e.g. local Ollama or AWS IAM Bedrock).
     *
     * @var list<string>
     */
    private const array KEYLESS_DRIVERS = ['ollama', 'bedrock'];

    /**
     * Determine whether the specified (or default) AI provider is configured.
     */
    public static function isProviderConfigured(?string $provider = null): bool
    {
        $provider ??= (string) config('ai.default', 'gemini');
        $providerConfig = config("ai.providers.{$provider}");

        if (! is_array($providerConfig)) {
            return false;
        }

        $driver = (string) ($providerConfig['driver'] ?? $provider);

        if (in_array($driver, self::KEYLESS_DRIVERS, true)) {
            return $driver !== 'ollama' || filled($providerConfig['url'] ?? null);
        }

        return filled($providerConfig['key'] ?? null);
    }

    /**
     * Reject AI requests when the upstream provider is not configured.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, ?string $feature = null): Response
    {
        $provider = match ($feature) {
            'chat' => config('ai.chat.provider'),
            'debate' => config('ai.debate.provider'),
            default => null,
        };

        if (! self::isProviderConfigured(is_string($provider) && trim($provider) !== '' ? trim($provider) : null)) {
            return $this->unconfiguredResponse();
        }

        return $next($request);
    }

    private function unconfiguredResponse(): Response
    {
        return response()->json([
            'message' => 'Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
        ], 503);
    }
}
