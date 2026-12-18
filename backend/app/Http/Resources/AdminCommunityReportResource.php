<?php

namespace App\Http\Resources;

use App\Models\CommunityReport;
use App\Models\User;
use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CommunityReport
 */
class AdminCommunityReportResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var CommunityReport $report */
        $report = $this->resource;
        $reporter = $report->relationLoaded('reporter') ? $report->reporter : null;
        $resolvedBy = $report->relationLoaded('resolvedBy') ? $report->resolvedBy : null;

        return [
            'id' => $report->id,
            'reason' => $report->reason->value,
            'reason_label' => $report->reason->label(),
            'details' => $report->details,
            'status' => $report->status->value,
            'created_at' => $report->created_at?->format(DateTimeInterface::ATOM),
            'resolved_at' => $report->resolved_at?->format(DateTimeInterface::ATOM),
            'resolution_note' => $report->resolution_note,
            'reporter' => $reporter instanceof User
                ? [
                    'id' => $reporter->id,
                    'name' => $reporter->name,
                ]
                : null,
            'resolved_by' => $resolvedBy instanceof User
                ? [
                    'id' => $resolvedBy->id,
                    'name' => $resolvedBy->name,
                ]
                : null,
            'post' => $report->relationLoaded('post') && $report->post !== null
                ? (new AdminCommunityPostResource($report->post))->toArray($request)
                : null,
        ];
    }
}
