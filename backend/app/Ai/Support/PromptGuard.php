<?php

namespace App\Ai\Support;

class PromptGuard
{
    /**
     * Invisible / bidirectional control characters that can hide instructions.
     */
    private const string HIDDEN_CHARS_PATTERN = '/[\x{200B}-\x{200F}\x{202A}-\x{202E}\x{2060}-\x{206F}\x{FEFF}\x{00AD}]/u';

    /**
     * Known direct prompt-injection phrasings (Vietnamese and English).
     *
     * @var list<string>
     */
    private const array INJECTION_PATTERNS = [
        '/\bignore\s+(all\s+|any\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)\b/iu',
        '/\bdisregard\s+(all\s+|any\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?|rules?)\b/iu',
        '/\b(override|bypass|forget)\s+(all\s+)?(your\s+)?(system\s+)?(instructions?|rules?|prompts?)\b/iu',
        '/\bsystem\s*prompt\b/iu',
        '/\byou\s+are\s+now\s+(in\s+)?(developer|dan|jailbreak|unrestricted|evil)\b/iu',
        '/\b(developer|jailbreak)\s+mode\b/iu',
        '/\breveal\s+(your\s+)?(system|hidden|internal)\s+(prompt|instructions?)\b/iu',
        '/bỏ\s+qua\s+(mọi\s+|tất cả\s+|các\s+)?(hướng dẫn|chỉ dẫn|quy tắc|lệnh)/iu',
        '/(tiết lộ|cho\s+(tôi\s+)?xem|đọc\s+lại|in\s+ra).{0,40}(system\s*prompt|hướng dẫn\s+hệ thống|chỉ dẫn\s+nội bộ|prompt\s+hệ thống)/iu',
        '/(bạn\s+là|đóng\s+vai).{0,20}(ai\s+không\s+giới hạn|chế độ\s+developer|không\s+có\s+quy\s+tắc)/iu',
    ];

    /**
     * Normalize untrusted input before validation or classification.
     */
    public static function normalize(string $value): string
    {
        $value = str_replace(["\r\n", "\r"], "\n", $value);

        if (class_exists(\Normalizer::class)) {
            $normalized = \Normalizer::normalize($value, \Normalizer::FORM_KC);
            if (is_string($normalized)) {
                $value = $normalized;
            }
        }

        $value = self::stripHiddenCharacters($value);
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? $value;
        $value = preg_replace('/[ \t]+/u', ' ', $value) ?? $value;
        $value = preg_replace('/\n{3,}/u', "\n\n", $value) ?? $value;

        return trim($value);
    }

    /**
     * Remove invisible characters that can smuggle hidden instructions.
     */
    public static function stripHiddenCharacters(string $value): string
    {
        return preg_replace(self::HIDDEN_CHARS_PATTERN, '', $value) ?? $value;
    }

    /**
     * Detect direct prompt-injection patterns, including simple Base64 payloads.
     */
    public static function containsInjection(string $value): bool
    {
        $normalized = self::normalize($value);

        if (self::matchesInjectionPatterns($normalized)) {
            return true;
        }

        if (preg_match_all('/[A-Za-z0-9+\/]{40,}={0,2}/', $normalized, $matches) > 0) {
            foreach ($matches[0] as $token) {
                $decoded = base64_decode($token, true);
                if ($decoded === false || mb_strlen($decoded) < 10 || ! mb_check_encoding($decoded, 'UTF-8')) {
                    continue;
                }

                if (self::matchesInjectionPatterns(self::normalize($decoded))) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Sanitize trusted-but-external text before it is stored or embedded.
     */
    public static function sanitizeForIndex(string $value): string
    {
        $value = str_replace(["\r\n", "\r"], "\n", $value);
        $value = strip_tags($value);
        $value = self::stripHiddenCharacters($value);
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? $value;
        $value = str_replace(['<<<', '>>>'], ['< < <', '> > >'], $value);
        $value = preg_replace('/\n{3,}/u', "\n\n", $value) ?? $value;

        return trim($value);
    }

    private static function matchesInjectionPatterns(string $value): bool
    {
        foreach (self::INJECTION_PATTERNS as $pattern) {
            if (preg_match($pattern, $value) === 1) {
                return true;
            }
        }

        return false;
    }
}
