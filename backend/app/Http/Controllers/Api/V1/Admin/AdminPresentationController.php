<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\AdminPresentationResource;
use App\Jobs\EvaluatePresentationJob;
use App\Models\PresentationSession;
use App\Support\CommunityTextHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AdminPresentationController extends Controller
{
    /**
     * List and filter presentation sessions across all students.
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();
        $student = $request->string('student')->trim()->value();
        $status = $request->string('status')->trim()->value();
        $minScore = $request->input('min_score') ?? $request->input('score_min');
        $maxScore = $request->input('max_score') ?? $request->input('score_max');
        $dateFrom = $request->input('date_from') ?? $request->input('start_date') ?? $request->input('from');
        $dateTo = $request->input('date_to') ?? $request->input('end_date') ?? $request->input('to');

        $query = PresentationSession::query()
            ->with(['user.media', 'reviewedBy.media'])
            ->when($search !== '', function ($q) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $q->where(function ($subQuery) use ($pattern): void {
                    $subQuery->whereRaw("title LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereHas('user', function ($uq) use ($pattern): void {
                            $uq->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                                ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]);
                        });
                });
            })
            ->when($student !== '', function ($q) use ($student): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($student).'%';
                $q->whereHas('user', function ($uq) use ($pattern): void {
                    $uq->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]);
                });
            })
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($minScore !== null && $minScore !== '', fn ($q) => $q->where('overall_score', '>=', (int) $minScore))
            ->when($maxScore !== null && $maxScore !== '', fn ($q) => $q->where('overall_score', '<=', (int) $maxScore))
            ->when($dateFrom, fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo, fn ($q) => $q->whereDate('created_at', '<=', $dateTo))
            ->latest('created_at');

        $perPage = max(1, min($request->integer('per_page', 15), 100));
        $sessions = $query->paginate($perPage);

        return AdminPresentationResource::collection($sessions)->response();
    }

    /**
     * Display the specified presentation session.
     */
    public function show(string $id): AdminPresentationResource
    {
        $session = PresentationSession::with(['user.media', 'reviewedBy.media'])->findOrFail($id);

        return AdminPresentationResource::make($session);
    }

    /**
     * Stream recorded audio for a presentation session.
     */
    public function streamAudio(string $id): BinaryFileResponse|JsonResponse
    {
        $session = PresentationSession::find($id);

        if (! $session || ! $session->audio_path || ! Storage::disk('local')->fileExists($session->audio_path)) {
            return response()->json([
                'message' => 'Tệp ghi âm không tồn tại.',
            ], 404);
        }

        $fullPath = Storage::disk('local')->path($session->audio_path);
        $mime = @mime_content_type($fullPath) ?: 'audio/webm';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Accept-Ranges' => 'bytes',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Update instructor feedback and reviewer info.
     */
    public function updateFeedback(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'instructor_notes' => ['required', 'string', 'max:2000'],
        ]);

        $session = PresentationSession::findOrFail($id);

        $session->update([
            'instructor_notes' => $validated['instructor_notes'],
            'instructor_feedback_at' => now(),
            'reviewed_by_id' => $request->user()->id,
        ]);

        $session->load(['user.media', 'reviewedBy.media']);

        return response()->json([
            'message' => 'Lưu nhận xét của giảng viên thành công.',
            'data' => AdminPresentationResource::make($session),
        ]);
    }

    /**
     * Retry AI evaluation for a presentation session.
     */
    public function retry(string $id): JsonResponse
    {
        $session = PresentationSession::findOrFail($id);

        $updated = PresentationSession::query()
            ->whereKey($session->id)
            ->where('status', 'failed')
            ->update([
                'status' => 'processing',
                'started_processing_at' => now(),
                'error_message' => null,
            ]);

        if ($updated === 0) {
            return response()->json([
                'message' => 'Chỉ có thể chấm lại các bài thuyết trình đang ở trạng thái thất bại.',
            ], 422);
        }

        $session->refresh();
        $session->load(['user.media', 'reviewedBy.media']);
        EvaluatePresentationJob::dispatch($session);

        return response()->json([
            'message' => 'Đã gửi lại bài thuyết trình vào hàng đợi chấm điểm AI.',
            'data' => AdminPresentationResource::make($session),
        ], 202);
    }
}
