<?php

namespace App\Http\Controllers\Api\V1\Presentation;

use App\Http\Controllers\Controller;
use App\Http\Resources\PresentationSessionResource;
use App\Jobs\EvaluatePresentationJob;
use App\Models\PresentationSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class PresentationSessionController extends Controller
{
    /**
     * List all presentation sessions belonging to the authenticated user.
     */
    public function index(Request $request): JsonResponse
    {
        $perPage = max(1, min($request->integer('per_page', 15), 100));

        $sessions = $request->user()
            ->presentationSessions()
            ->latest('created_at')
            ->paginate($perPage);

        $sessions->through(
            static fn (PresentationSession $session): array => PresentationSessionResource::make($session)->resolve($request)
        );

        return response()->json($sessions);
    }

    /**
     * Show details of a specific presentation session.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $session = $request->user()
            ->presentationSessions()
            ->findOrFail($id);

        return response()->json([
            'data' => PresentationSessionResource::make($session),
        ]);
    }

    /**
     * Retry an evaluation job for a failed session.
     */
    public function retry(Request $request, string $id): JsonResponse
    {
        $session = $request->user()
            ->presentationSessions()
            ->findOrFail($id);

        $updated = PresentationSession::query()
            ->whereKey($session->id)
            ->where('user_id', $request->user()->id)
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
        EvaluatePresentationJob::dispatch($session);

        return response()->json([
            'message' => 'Đã gửi lại bài thuyết trình vào hàng đợi chấm điểm AI.',
            'data' => PresentationSessionResource::make($session),
        ], 202);
    }

    /**
     * Safely stream the recorded audio file to the owner.
     */
    public function streamAudio(Request $request, string $id): BinaryFileResponse
    {
        $session = $request->user()
            ->presentationSessions()
            ->findOrFail($id);

        if (! $session->audio_path || ! Storage::disk('local')->fileExists($session->audio_path)) {
            abort(404, 'Tệp ghi âm không tồn tại.');
        }

        $fullPath = Storage::disk('local')->path($session->audio_path);
        $mime = mime_content_type($fullPath) ?: 'audio/webm';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Accept-Ranges' => 'bytes',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Delete a presentation session and its audio file.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $session = $request->user()
            ->presentationSessions()
            ->findOrFail($id);

        return DB::transaction(function () use ($session): JsonResponse {
            $locked = PresentationSession::query()
                ->whereKey($session->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null) {
                abort(404);
            }

            if ($locked->status === 'processing') {
                return response()->json([
                    'message' => 'Không thể xóa bài thuyết trình đang được AI phân tích.',
                ], 422);
            }

            $audioPath = $locked->audio_path;
            $locked->delete();

            if (is_string($audioPath) && $audioPath !== '') {
                DB::afterCommit(static function () use ($audioPath): void {
                    if (Storage::disk('local')->fileExists($audioPath)) {
                        Storage::disk('local')->delete($audioPath);
                    }
                });
            }

            return response()->json([
                'message' => 'Đã xóa bài thuyết trình thành công.',
            ]);
        });
    }
}
