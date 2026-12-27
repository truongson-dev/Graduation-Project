<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;

class StudentNotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $notifications = $user->notifications()->limit(30)->get();

        return response()->json([
            'data' => [
                'items' => $notifications->map(fn (DatabaseNotification $notification): array => [
                    'id' => $notification->id,
                    'kind' => (string) $notification->data['kind'],
                    'title' => (string) $notification->data['title'],
                    'message' => (string) $notification->data['message'],
                    'link' => (string) $notification->data['link'],
                    'read_at' => $notification->read_at?->toISOString(),
                    'created_at' => (string) $notification->created_at->toISOString(),
                ])->values()->all(),
                'unread_count' => $user->unreadNotifications()->count(),
            ],
        ]);
    }

    public function markRead(Request $request, string $notification): JsonResponse
    {
        $request->user()->unreadNotifications()
            ->whereKey($notification)
            ->update(['read_at' => now()]);

        $request->user()->notifications()->whereKey($notification)->firstOrFail();

        return response()->json(['data' => ['unread_count' => $request->user()->unreadNotifications()->count()]]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json(['data' => ['unread_count' => $request->user()->unreadNotifications()->count()]]);
    }
}
