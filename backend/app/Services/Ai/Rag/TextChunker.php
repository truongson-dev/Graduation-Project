<?php

namespace App\Services\Ai\Rag;

class TextChunker
{
    /**
     * Split text into overlapping chunks along paragraph and sentence boundaries.
     *
     * @return list<string>
     */
    public function chunk(string $text, ?int $maxChars = null, ?int $overlap = null): array
    {
        $maxChars = max(200, $maxChars ?? (int) config('ai.rag.chunk_size', 1200));
        $overlap = max(0, min($maxChars - 50, $overlap ?? (int) config('ai.rag.chunk_overlap', 150)));

        $text = trim(str_replace(["\r\n", "\r"], "\n", $text));
        if ($text === '') {
            return [];
        }

        $paragraphs = preg_split('/\n{2,}/', $text) ?: [$text];
        $chunks = [];
        $current = '';

        foreach ($paragraphs as $paragraph) {
            $paragraph = trim($paragraph);
            if ($paragraph === '') {
                continue;
            }

            foreach ($this->splitOversizedBlock($paragraph, $maxChars) as $block) {
                $candidate = $current === '' ? $block : $current."\n\n".$block;

                if (mb_strlen($candidate) <= $maxChars) {
                    $current = $candidate;

                    continue;
                }

                if ($current !== '') {
                    $chunks[] = $current;
                }

                $tail = $this->tail($current, $overlap);
                $current = $tail === '' ? $block : $tail."\n\n".$block;

                if (mb_strlen($current) > $maxChars) {
                    $chunks[] = $current;
                    $current = $this->tail($current, $overlap);
                }
            }
        }

        if (trim($current) !== '') {
            $chunks[] = trim($current);
        }

        return array_values(array_filter($chunks, static fn (string $chunk): bool => trim($chunk) !== ''));
    }

    /**
     * Split a block larger than the chunk limit into sentence or fixed-size pieces.
     *
     * @return list<string>
     */
    private function splitOversizedBlock(string $block, int $maxChars): array
    {
        if (mb_strlen($block) <= $maxChars) {
            return [$block];
        }

        $sentences = preg_split('/(?<=[.!?…])\s+/u', $block) ?: [$block];
        $pieces = [];
        $buffer = '';

        foreach ($sentences as $sentence) {
            $sentence = trim($sentence);
            if ($sentence === '') {
                continue;
            }

            if (mb_strlen($sentence) > $maxChars) {
                if ($buffer !== '') {
                    $pieces[] = $buffer;
                    $buffer = '';
                }

                foreach ($this->hardSplit($sentence, $maxChars) as $part) {
                    $pieces[] = $part;
                }

                continue;
            }

            $candidate = $buffer === '' ? $sentence : $buffer.' '.$sentence;
            if (mb_strlen($candidate) <= $maxChars) {
                $buffer = $candidate;
            } else {
                if ($buffer !== '') {
                    $pieces[] = $buffer;
                }
                $buffer = $sentence;
            }
        }

        if ($buffer !== '') {
            $pieces[] = $buffer;
        }

        return $pieces;
    }

    /**
     * @return list<string>
     */
    private function hardSplit(string $text, int $maxChars): array
    {
        $parts = [];
        $offset = 0;
        $length = mb_strlen($text);

        while ($offset < $length) {
            $parts[] = trim(mb_substr($text, $offset, $maxChars));
            $offset += $maxChars;
        }

        return array_values(array_filter($parts, static fn (string $part): bool => $part !== ''));
    }

    private function tail(string $text, int $overlap): string
    {
        if ($overlap <= 0 || $text === '') {
            return '';
        }

        $tail = mb_substr($text, -$overlap);
        $spacePos = mb_strpos($tail, ' ');

        if ($spacePos !== false && $spacePos < mb_strlen($tail) - 1) {
            $tail = mb_substr($tail, $spacePos + 1);
        }

        return trim($tail);
    }
}
