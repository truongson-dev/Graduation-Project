<?php

namespace App\Services\Debate;

use App\Ai\Agents\DebateOpponent;
use App\Ai\Support\PreflightGuard;
use App\Ai\Support\PromptGuard;
use App\Exceptions\DebateConflictException;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use App\Support\CommunityTextHelper;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DebateTurnService
{
    public function __construct(
        private readonly DebateSessionService $sessionService,
        private readonly PreflightGuard $preflightGuard,
    ) {}

    /**
     * Submit the learner's active turn content.
     */
    public function submitLearnerTurn(User $user, string $sessionId, string $content): DebateSession
    {
        $trimmed = CommunityTextHelper::trimUnicode($content);
        $normalized = PromptGuard::normalize($trimmed);

        if ($normalized === '') {
            throw ValidationException::withMessages([
                'content' => ['Vui lòng nhập nội dung lượt của bạn.'],
            ]);
        }

        $precheck = $this->sessionService->performLockedAction(
            $user,
            $sessionId,
            function (DebateSession $session, CarbonInterface $now): array {
                $this->sessionService->ensureStartedIfPrepElapsed($session, $now);

                if ($session->status === 'preparing') {
                    throw $this->sessionService->conflict(
                        'Phiên tranh biện đang trong thời gian chuẩn bị. Vui lòng bấm bắt đầu hoặc chờ hết giờ chuẩn bị.',
                        $session
                    );
                }

                if ($session->status !== 'in_progress') {
                    throw $this->sessionService->conflict('Không thể nộp lượt ở trạng thái hiện tại.', $session);
                }

                $turn = $session->turns()
                    ->where('turn_index', $session->current_turn_index)
                    ->lockForUpdate()
                    ->first();

                if ($turn === null) {
                    throw $this->sessionService->conflict('Không tìm thấy lượt hiện tại của phiên.', $session);
                }

                if ($turn->speaker !== 'learner') {
                    throw $this->sessionService->conflict(
                        'Đang là lượt của AI đối thủ, bạn chưa thể nộp lượt.',
                        $session,
                        $turn
                    );
                }

                if ($turn->status !== 'pending') {
                    throw $this->sessionService->conflict('Lượt này đã được xử lý trước đó.', $session, $turn);
                }

                $session->last_activity_at = $now;
                $session->save();

                return ['turn_index' => (int) $turn->turn_index];
            }
        );

        $moderation = $this->preflightGuard->checkDebateTurn($normalized);

        if ($moderation['rejected']) {
            throw ValidationException::withMessages([
                'content' => [$moderation['message'] ?? 'Nội dung không phù hợp để gửi.'],
            ]);
        }

        $outcome = $this->sessionService->performLockedAction(
            $user,
            $sessionId,
            function (DebateSession $session, CarbonInterface $now) use ($precheck, $normalized, $moderation): array {
                if ($session->status !== 'in_progress') {
                    throw $this->sessionService->conflict('Không thể nộp lượt ở trạng thái hiện tại.', $session);
                }

                $expectedIndex = (int) $precheck['turn_index'];

                if ((int) $session->current_turn_index !== $expectedIndex) {
                    throw $this->sessionService->conflict(
                        'Lượt hiện tại đã thay đổi. Vui lòng tải lại phiên.',
                        $session
                    );
                }

                $turn = $session->turns()
                    ->where('turn_index', $expectedIndex)
                    ->lockForUpdate()
                    ->first();

                if ($turn === null || $turn->speaker !== 'learner' || $turn->status !== 'pending') {
                    throw $this->sessionService->conflict('Lượt này đã được xử lý trước đó.', $session, $turn);
                }

                $startedAt = $turn->started_at ?? $now->copy();
                $wasOvertime = $turn->deadline_at !== null && $now->greaterThan($turn->deadline_at);

                $turn->fill([
                    'content' => $normalized,
                    'status' => 'completed',
                    'started_at' => $startedAt,
                    'completed_at' => $now,
                    'duration_seconds' => max(0, $now->getTimestamp() - $startedAt->getTimestamp()),
                    'was_overtime' => $wasOvertime,
                    'moderation_flags' => $moderation['flags'] !== [] ? $moderation['flags'] : null,
                    'error_message' => null,
                ])->save();

                $becameJudging = $this->sessionService->advanceAfterTurnLocked($session, $turn, $now);

                return [
                    'session' => $session->fresh(['turns']),
                    'became_judging' => $becameJudging,
                ];
            }
        );

        if ($outcome['became_judging']) {
            EvaluateDebateSessionJob::dispatch($sessionId);
        }

        return $outcome['session'];
    }

    /**
     * Skip the learner's active turn.
     */
    public function skipLearnerTurn(User $user, string $sessionId): DebateSession
    {
        $outcome = $this->sessionService->performLockedAction(
            $user,
            $sessionId,
            function (DebateSession $session, CarbonInterface $now): array {
                $this->sessionService->ensureStartedIfPrepElapsed($session, $now);

                if ($session->status === 'preparing') {
                    throw $this->sessionService->conflict(
                        'Phiên tranh biện đang trong thời gian chuẩn bị. Vui lòng bấm bắt đầu hoặc chờ hết giờ chuẩn bị.',
                        $session
                    );
                }

                if ($session->status !== 'in_progress') {
                    throw $this->sessionService->conflict('Không thể bỏ qua lượt ở trạng thái hiện tại.', $session);
                }

                $turn = $session->turns()
                    ->where('turn_index', $session->current_turn_index)
                    ->lockForUpdate()
                    ->first();

                if ($turn === null) {
                    throw $this->sessionService->conflict('Không tìm thấy lượt hiện tại của phiên.', $session);
                }

                if ($turn->speaker !== 'learner') {
                    throw $this->sessionService->conflict(
                        'Đang là lượt của AI đối thủ, bạn không thể bỏ qua lượt này.',
                        $session,
                        $turn
                    );
                }

                if ($turn->status !== 'pending') {
                    throw $this->sessionService->conflict('Lượt này đã được xử lý trước đó.', $session, $turn);
                }

                $startedAt = $turn->started_at ?? $now->copy();
                $wasOvertime = $turn->deadline_at !== null && $now->greaterThan($turn->deadline_at);

                $turn->fill([
                    'content' => null,
                    'status' => 'skipped',
                    'started_at' => $startedAt,
                    'completed_at' => $now,
                    'duration_seconds' => max(0, $now->getTimestamp() - $startedAt->getTimestamp()),
                    'was_overtime' => $wasOvertime,
                    'moderation_flags' => null,
                    'error_message' => null,
                ])->save();

                $becameJudging = $this->sessionService->advanceAfterTurnLocked($session, $turn, $now);

                return [
                    'session' => $session->fresh(['turns']),
                    'became_judging' => $becameJudging,
                ];
            }
        );

        if ($outcome['became_judging']) {
            EvaluateDebateSessionJob::dispatch($sessionId);
        }

        return $outcome['session'];
    }

    /**
     * Lock the current AI turn as generating before opening the SSE stream.
     *
     * @return array{session_id: string, turn_index: int}
     */
    public function prepareAiStream(User $user, string $sessionId): array
    {
        return $this->sessionService->performLockedAction(
            $user,
            $sessionId,
            function (DebateSession $session, CarbonInterface $now): array {
                $this->sessionService->ensureStartedIfPrepElapsed($session, $now);

                if ($session->status === 'preparing') {
                    throw $this->sessionService->conflict(
                        'Phiên tranh biện đang trong thời gian chuẩn bị. Vui lòng bấm bắt đầu hoặc chờ hết giờ chuẩn bị.',
                        $session
                    );
                }

                if ($session->status !== 'in_progress') {
                    throw $this->sessionService->conflict(
                        'Không thể tạo phản hồi AI ở trạng thái hiện tại.',
                        $session
                    );
                }

                $turn = $session->turns()
                    ->where('turn_index', $session->current_turn_index)
                    ->lockForUpdate()
                    ->first();

                if ($turn === null) {
                    throw $this->sessionService->conflict('Không tìm thấy lượt hiện tại của phiên.', $session);
                }

                if ($turn->speaker !== 'ai') {
                    throw $this->sessionService->conflict(
                        'Đang là lượt của bạn, chưa đến lượt AI đối thủ.',
                        $session,
                        $turn
                    );
                }

                if ($turn->status === 'generating') {
                    throw $this->sessionService->conflict(
                        'AI đang tạo phản hồi cho lượt này. Vui lòng chờ.',
                        $session,
                        $turn
                    );
                }

                if (! in_array($turn->status, ['pending', 'failed'], true)) {
                    throw $this->sessionService->conflict(
                        'Lượt này đã hoàn tất hoặc không thể tạo phản hồi.',
                        $session,
                        $turn
                    );
                }

                $turn->fill([
                    'status' => 'generating',
                    'content' => null,
                    'started_at' => $now,
                    'deadline_at' => null,
                    'completed_at' => null,
                    'duration_seconds' => null,
                    'was_overtime' => false,
                    'model' => null,
                    'latency_ms' => null,
                    'error_message' => null,
                ])->save();

                $session->last_activity_at = $now;
                $session->save();

                return [
                    'session_id' => $session->id,
                    'turn_index' => (int) $turn->turn_index,
                ];
            }
        );
    }

    public function makeOpponent(DebateSession $session, DebateTurn $turn): DebateOpponent
    {
        $topic = $session->relationLoaded('topic') ? $session->topic : null;

        return new DebateOpponent(
            session: $session,
            turnIndex: (int) $turn->turn_index,
            difficulty: $topic?->difficulty ?? 'medium',
            topicDescription: $session->topic_source === 'bank' ? $topic?->description : null,
        );
    }

    public function buildOpponentPrompt(DebateSession $session, DebateTurn $turn): string
    {
        $phaseLabels = [
            'opening' => 'Mở bài',
            'rebuttal' => 'Phản biện',
            'closing' => 'Kết luận',
        ];
        $phase = (string) $turn->phase;
        $wordRange = $phase === 'closing' ? '60-90 từ' : '80-120 từ';
        $goal = match ($phase) {
            'opening' => 'Mở bài: nêu rõ lập trường phe của bạn, đưa ra 1 luận điểm chính kèm lý do và ví dụ phổ thông để định vị vấn đề.',
            'rebuttal' => 'Phản biện: phản hồi trực tiếp vào luận điểm mạnh nhất của người học, chỉ ra lỗ hổng hoặc ngụy biện và đưa ra 1 phản biện rõ ràng.',
            'closing' => 'Kết luận: tóm tắt xung đột chính và khẳng định phe bạn thuyết phục hơn; KHÔNG thêm luận điểm mới.',
            default => '',
        };
        $sideLabel = $turn->side === 'pro' ? 'Pro (Ủng hộ)' : 'Con (Phản đối)';

        $parts = [
            "Lượt hiện tại: {$turn->turn_index}/6 - ".($phaseLabels[$phase] ?? $phase)." - Phe {$sideLabel}",
            "Mục tiêu pha: {$goal}",
            "Độ dài bắt buộc: {$wordRange}.",
            'Hãy viết lời nói của bạn cho lượt này bằng ngôn ngữ phiên. Chỉ trả về nội dung lời nói, không tiêu đề, không gạch đầu dòng, không giải thích thêm.',
        ];

        $turns = $session->relationLoaded('turns') ? $session->turns : $session->turns()->get();
        $previousLearnerTurn = $turns
            ->where('speaker', 'learner')
            ->where('turn_index', '<', (int) $turn->turn_index)
            ->where('status', 'completed')
            ->sortByDesc('turn_index')
            ->first();

        if ($previousLearnerTurn !== null && ! empty($previousLearnerTurn->moderation_flags)) {
            $parts[] = 'Ghi chú kiểm duyệt: lượt gần nhất của người học có cảnh báo thái độ nhẹ. Hãy giữ bình tĩnh, không công kích cá nhân, chỉ phản biện luận điểm.';
        }

        return implode("\n", $parts);
    }

    /**
     * Persist a completed AI stream turn and advance the session.
     *
     * @return array{session: DebateSession, turn: DebateTurn, became_judging: bool}
     */
    public function completeStream(
        string $sessionId,
        int $turnIndex,
        string $content,
        ?string $model,
        ?int $latencyMs,
    ): array {
        return DB::transaction(function () use ($sessionId, $turnIndex, $content, $model, $latencyMs): array {
            $session = DebateSession::query()->whereKey($sessionId)->lockForUpdate()->first();

            if ($session === null || $session->status !== 'in_progress') {
                throw new DebateConflictException('Phiên tranh biện không còn ở trạng thái đang diễn ra.');
            }

            $turn = $session->turns()
                ->where('turn_index', $turnIndex)
                ->lockForUpdate()
                ->first();

            if ($turn === null || $turn->status !== 'generating') {
                throw new DebateConflictException('Lượt AI không còn ở trạng thái đang tạo phản hồi.');
            }

            $now = now();
            $startedAt = $turn->started_at;

            $turn->fill([
                'content' => $content,
                'status' => 'completed',
                'completed_at' => $now,
                'duration_seconds' => $startedAt !== null
                    ? max(0, $now->getTimestamp() - $startedAt->getTimestamp())
                    : null,
                'model' => $model,
                'latency_ms' => $latencyMs,
                'was_overtime' => false,
                'error_message' => null,
            ])->save();

            $becameJudging = $this->sessionService->advanceAfterTurnLocked($session, $turn, $now);

            return [
                'session' => $session->fresh(['turns']),
                'turn' => $turn->fresh(),
                'became_judging' => $becameJudging,
            ];
        });
    }

    /**
     * Mark a generating AI turn as failed so the learner can retry the stream.
     */
    public function failStream(
        string $sessionId,
        int $turnIndex,
        string $errorMessage,
        ?int $latencyMs = null,
    ): void {
        DB::transaction(function () use ($sessionId, $turnIndex, $errorMessage, $latencyMs): void {
            $session = DebateSession::query()->whereKey($sessionId)->lockForUpdate()->first();

            if ($session === null) {
                return;
            }

            $turn = $session->turns()
                ->where('turn_index', $turnIndex)
                ->lockForUpdate()
                ->first();

            if ($turn === null || $turn->status !== 'generating') {
                return;
            }

            $turn->fill([
                'status' => 'failed',
                'content' => null,
                'error_message' => $errorMessage,
                'latency_ms' => $latencyMs,
                'completed_at' => null,
            ])->save();

            if (in_array($session->status, ['preparing', 'in_progress'], true)) {
                $session->last_activity_at = now();
                $session->save();
            }
        });
    }
}
