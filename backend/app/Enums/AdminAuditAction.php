<?php

namespace App\Enums;

enum AdminAuditAction: string
{
    case CommunityPostHidden = 'community_post.hidden';
    case CommunityPostRemoved = 'community_post.removed';
    case CommunityPostRestored = 'community_post.restored';
    case CommunityReportDismissed = 'community_report.dismissed';
    case PresentationSessionRetried = 'presentation_session.retried';
    case PresentationSessionDeleted = 'presentation_session.deleted';
    case PresentationSessionBulkRetried = 'presentation_session.bulk_retried';
}
