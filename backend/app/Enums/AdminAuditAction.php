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
    case DebateTopicCreated = 'debate_topic.created';
    case DebateTopicUpdated = 'debate_topic.updated';
    case DebateTopicDeleted = 'debate_topic.deleted';
    case DebateSessionRetried = 'debate_session.retried';
}
