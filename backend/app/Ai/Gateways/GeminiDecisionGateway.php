<?php

namespace App\Ai\Gateways;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\UploadedFile;
use Laravel\Ai\Classification\Boolean;
use Laravel\Ai\Classification\Choice;
use Laravel\Ai\Classification\Score;
use Laravel\Ai\Contracts\Gateway\ClassificationGateway;
use Laravel\Ai\Contracts\Providers\ClassificationProvider;
use Laravel\Ai\Contracts\Providers\Provider as ProviderContract;
use Laravel\Ai\Contracts\Question;
use Laravel\Ai\Files\File;
use Laravel\Ai\Gateway\Concerns\CreatesClient;
use Laravel\Ai\Gateway\Concerns\HandlesFailoverErrors;
use Laravel\Ai\Responses\ClassificationResponse;
use Laravel\Ai\Responses\Data\Answer;
use Laravel\Ai\Responses\Data\BooleanAnswer;
use Laravel\Ai\Responses\Data\ChoiceAnswer;
use Laravel\Ai\Responses\Data\Meta;
use Laravel\Ai\Responses\Data\ScoreAnswer;
use Laravel\Ai\Responses\Data\TextUsage;
use Throwable;

class GeminiDecisionGateway implements ClassificationGateway
{
    use CreatesClient;
    use HandlesFailoverErrors {
        retryAfterSeconds as private baseRetryAfterSeconds;
    }

    private int $currentTimeout = 30;

    /**
     * Evaluate closed-ended questions against shared input via Gemini Decisions API.
     *
     * @param  string|array<string, mixed>  $state
     * @param  array<string, Question>  $questions
     * @param  array<string, mixed>  $providerOptions
     * @param  array<int|string, File|UploadedFile>  $attachments
     */
    public function classify(
        ClassificationProvider $provider,
        string $model,
        string|array $state,
        array $questions,
        int $timeout = 30,
        array $providerOptions = [],
        array $attachments = [],
    ): ClassificationResponse {
        $this->currentTimeout = $timeout;

        try {
            $response = $this->withErrorHandling(
                $provider->name(),
                fn () => $this->client($provider, $timeout)->post('decisions', array_merge($providerOptions, [
                    'model' => $model,
                    'input' => $state,
                    'questions' => array_map($this->mapQuestion(...), $questions),
                ])),
            );
        } finally {
            $this->currentTimeout = 30;
        }

        $rawJson = $response->json();
        /** @var array<string, mixed> $data */
        $data = is_array($rawJson) ? $rawJson : [];
        $answers = [];

        foreach (is_array($data['answers'] ?? null) ? $data['answers'] : [] as $key => $answer) {
            if (is_string($key) && is_array($answer) && ($mapped = $this->mapAnswer($answer, $questions[$key] ?? null))) {
                $answers[$key] = $mapped;
            }
        }

        $usage = is_array($data['usage'] ?? null) ? $data['usage'] : [];

        return new ClassificationResponse(
            $answers,
            new TextUsage(
                inputTokens: (int) ($usage['total_input_tokens'] ?? $usage['input_tokens'] ?? 0),
                outputTokens: (int) ($usage['total_output_tokens'] ?? $usage['output_tokens'] ?? 0),
            ),
            new Meta($provider->name(), (string) ($data['model'] ?? $model)),
        );
    }

    /**
     * Get an HTTP client for the Gemini Decisions API.
     */
    protected function client(ProviderContract $provider, ?int $timeout = null): PendingRequest
    {
        $credentials = $provider->providerCredentials();
        $additional = $provider->additionalConfiguration();
        $headers = is_array($additional['headers'] ?? null) ? $additional['headers'] : [];

        return $this->createClient(
            $this->baseUrl($provider),
            array_filter(['x-goog-api-key' => $credentials['key'] ?? null]),
            $headers,
            $timeout ?? 60,
        );
    }

    /**
     * Get the base URL for the Gemini Decisions API.
     */
    protected function baseUrl(ProviderContract $provider): string
    {
        $url = $provider->additionalConfiguration()['url'] ?? 'https://generativelanguage.googleapis.com/v1beta/';

        return rtrim(is_string($url) ? $url : 'https://generativelanguage.googleapis.com/v1beta/', '/');
    }

    /**
     * Cap Retry-After sleep so transient preflight retries never exceed preflight timeout.
     */
    protected function retryAfterSeconds(Throwable $exception): ?int
    {
        $seconds = $this->baseRetryAfterSeconds($exception);

        if ($seconds === null) {
            return null;
        }

        $maxRetryAfter = max(0, min($this->currentTimeout, (int) config('ai.preflight.timeout', 3)));

        return $seconds <= $maxRetryAfter ? $seconds : null;
    }

    /**
     * Map a Laravel AI Question object to the Gemini Decisions wire format.
     *
     * @return array<string, mixed>
     */
    protected function mapQuestion(Question $question): array
    {
        return match (true) {
            $question instanceof Boolean => array_filter([
                'type' => 'noul',
                'instructions' => $question->instructions,
                'criteria' => $question->criteria,
            ], static fn (mixed $value): bool => $value !== null),
            $question instanceof Choice => [
                'type' => 'choice',
                'instructions' => $question->instructions,
                'criteria' => $question->options,
            ],
            $question instanceof Score => [
                'type' => 'score',
                'instructions' => $question->instructions,
                'criteria' => $question->levels,
            ],
            default => $question->toArray(),
        };
    }

    /**
     * Map a raw Gemini Decisions answer item into a typed Answer instance.
     *
     * @param  array<string, mixed>  $answer
     */
    protected function mapAnswer(array $answer, ?Question $question = null): ?Answer
    {
        return match ($answer['type'] ?? null) {
            'noul' => is_numeric($answer['noul'] ?? null) ? new BooleanAnswer((float) $answer['noul']) : null,
            'choice' => $this->mapChoiceAnswer($answer),
            'score' => $this->mapScoreAnswer($answer, $question),
            default => null,
        };
    }

    /**
     * Map a choice answer, resolving top choice from probabilities if omitted.
     *
     * @param  array<string, mixed>  $answer
     */
    private function mapChoiceAnswer(array $answer): ?ChoiceAnswer
    {
        /** @var array<string, float> $probabilities */
        $probabilities = [];
        foreach (is_array($answer['probabilities'] ?? null) ? $answer['probabilities'] : [] as $option => $prob) {
            if (is_string($option) && is_numeric($prob)) {
                $probabilities[$option] = (float) $prob;
            }
        }

        $choice = $answer['choice'] ?? $answer['top_choice'] ?? null;

        if (! is_string($choice) && $probabilities !== []) {
            $maxProb = max($probabilities);
            $matched = array_search($maxProb, $probabilities, true);
            $choice = is_string($matched) ? $matched : null;
        }

        if (! is_string($choice)) {
            return null;
        }

        return new ChoiceAnswer(
            $choice,
            $probabilities,
            is_numeric($answer['confidence'] ?? null) ? (float) $answer['confidence'] : null,
        );
    }

    /**
     * Map a score answer into a typed ScoreAnswer instance.
     *
     * @param  array<string, mixed>  $answer
     */
    private function mapScoreAnswer(array $answer, ?Question $question): ?ScoreAnswer
    {
        if (! is_numeric($answer['score'] ?? null)) {
            return null;
        }

        $probabilities = [];
        foreach (is_array($answer['probabilities'] ?? null) ? $answer['probabilities'] : [] as $level => $prob) {
            if (is_numeric($level) && is_numeric($prob)) {
                $probabilities[(int) $level] = (float) $prob;
            }
        }
        ksort($probabilities);

        $rawLegend = $answer['legend'] ?? ($question instanceof Score ? $question->levels : []);
        $legend = [];
        foreach (is_array($rawLegend) ? $rawLegend : [] as $level => $label) {
            $legend[(int) $level] = $label;
        }
        ksort($legend);

        return new ScoreAnswer(
            (float) $answer['score'],
            $probabilities,
            $legend,
            is_numeric($answer['confidence'] ?? null) ? (float) $answer['confidence'] : null,
        );
    }
}
