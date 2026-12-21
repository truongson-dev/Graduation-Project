<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Http\Controllers\Controller;
use App\Models\AiMessageArtifact;
use App\Models\AiMessageSource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Laravel\Ai\Models\Conversation;

class ConversationDestroyController extends Controller
{
    /**
     * Delete a conversation and its stored messages, sources and artifacts.
     */
    public function __invoke(Request $request, Conversation $conversation): Response
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        abort_unless(Gate::allows('delete', $conversation), 404, 'Không tìm thấy hội thoại.');

        DB::transaction(function () use ($conversation): void {
            DB::table(config('ai.conversations.tables.messages', 'agent_conversation_messages'))
                ->where('conversation_id', $conversation->getKey())
                ->delete();

            AiMessageSource::query()
                ->where('conversation_id', $conversation->getKey())
                ->delete();

            AiMessageArtifact::query()
                ->where('conversation_id', $conversation->getKey())
                ->delete();

            $conversation->delete();
        });

        return response()->noContent();
    }
}
