<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Ai\Agents\AnswerGrader;
use App\Ai\Support\PreflightGuard;
use App\Data\Ai\AnswerFeedbackData;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\GradeAnswerRequest;
use App\Models\User;
use App\Services\Ai\AiRequestContext;
use App\Services\Ai\AiUsageLogger;
use Illuminate\Http\JsonResponse;
use Laravel\Ai\Exceptions\RateLimitedException;
use Throwable;

class FeedbackController extends Controller
{
    /**
     * Grade a learner answer and return structured feedback.
     */
    public function __invoke(
        GradeAnswerRequest $request,
        PreflightGuard $preflight,
        AiRequestContext $requestContext,
        AiUsageLogger $usageLogger,
    ): JsonResponse {
        $validated = $request->validated();
        $skill = (string) $validated['skill'];
        $question = (string) $validated['question'];
        $answer = (string) $validated['answer'];
        $context = is_string($validated['context'] ?? null) ? $validated['context'] : null;
        $user = $request->user();
        $userId = $user instanceof User ? (int) $user->getKey() : null;

        $requestContext->start('answer_grading', $userId);

        if ($rejection = $preflight->checkFeedback($skill, $question, $answer, $context)) {
            return response()->json([
                'message' => $rejection,
            ], 422);
        }

        $agent = new AnswerGrader(
            skill: $skill,
            question: $question,
            answer: $answer,
            context: $context,
        );

        $defaultProvider = (string) config('ai.default', 'gemini');
        $defaultModel = trim((string) config("ai.providers.{$defaultProvider}.models.text.default", ''));
        $startedAt = microtime(true);

        try {
            $response = $agent->prompt($this->prompt($agent));
            $feedback = AnswerFeedbackData::fromStructured($response->structured);

            $usageLogger->record(
                component: 'answer_grader',
                provider: $response->meta->provider ?? $defaultProvider,
                model: $response->meta->model ?? ($defaultModel !== '' ? $defaultModel : null),
                usage: $response->usage,
                userId: $userId,
                feature: 'answer_grading',
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );
        } catch (Throwable $exception) {
            $usageLogger->record(
                component: 'answer_grader',
                provider: $defaultProvider,
                model: $defaultModel !== '' ? $defaultModel : null,
                usage: null,
                userId: $userId,
                feature: 'answer_grading',
                status: 'error',
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );

            report($exception);

            if ($exception instanceof RateLimitedException) {
                return response()->json([
                    'message' => 'Trợ lý AI đang bận. Vui lòng thử lại sau ít phút.',
                ], 429);
            }

            return response()->json([
                'message' => 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
            ], 502);
        }

        return response()->json([
            'data' => $feedback->toArray(),
        ]);
    }

    /**
     * Build the grading prompt with clearly delimited, untrusted learner input.
     */
    private function prompt(AnswerGrader $agent): string
    {
        $skill = PreflightGuard::sanitizeDelimiters($agent->skill);
        $question = PreflightGuard::sanitizeDelimiters($agent->question);
        $answer = PreflightGuard::sanitizeDelimiters($agent->answer);

        $sections = [
            'KỸ NĂNG: '.$skill,
            "CÂU HỎI / TÌNH HUỐNG:\n<<<\n".$question."\n>>>",
        ];

        if ($agent->context !== null) {
            $sections[] = "BỐI CẢNH THÊM:\n<<<\n".PreflightGuard::sanitizeDelimiters($agent->context)."\n>>>";
        }

        $sections[] = "CÂU TRẢ LỜI CỦA NGƯỜI HỌC:\n<<<\n".$answer."\n>>>";

        return implode("\n\n", $sections);
    }
}
