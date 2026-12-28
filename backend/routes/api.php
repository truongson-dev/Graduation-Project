<?php

use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\V1\Admin\AdminAiUsageController;
use App\Http\Controllers\Api\V1\Admin\AdminCommunityPostController;
use App\Http\Controllers\Api\V1\Admin\AdminCommunityReportController;
use App\Http\Controllers\Api\V1\Admin\AdminCurriculumController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AdminDebateSessionController;
use App\Http\Controllers\Api\V1\Admin\AdminDebateTopicController;
use App\Http\Controllers\Api\V1\Admin\AdminPresentationController;
use App\Http\Controllers\Api\V1\Admin\AdminUserController;
use App\Http\Controllers\Api\V1\Ai\ChatController;
use App\Http\Controllers\Api\V1\Ai\ConversationDestroyController;
use App\Http\Controllers\Api\V1\Ai\ConversationIndexController;
use App\Http\Controllers\Api\V1\Ai\ConversationMessagesController;
use App\Http\Controllers\Api\V1\Ai\FeedbackController;
use App\Http\Controllers\Api\V1\Ai\PresentationEvaluationController;
use App\Http\Controllers\Api\V1\Auth\ForgotPasswordController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\MeController;
use App\Http\Controllers\Api\V1\Auth\RefreshTokenController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\ResetPasswordController;
use App\Http\Controllers\Api\V1\Auth\SendEmailVerificationController;
use App\Http\Controllers\Api\V1\Auth\SocialiteCallbackController;
use App\Http\Controllers\Api\V1\Auth\SocialiteExchangeController;
use App\Http\Controllers\Api\V1\Auth\SocialiteRedirectController;
use App\Http\Controllers\Api\V1\Auth\VerifyEmailController;
use App\Http\Controllers\Api\V1\Community\CommunityFeedController;
use App\Http\Controllers\Api\V1\Community\CommunityInteractionController;
use App\Http\Controllers\Api\V1\Community\CommunityPostController;
use App\Http\Controllers\Api\V1\Debate\DebateConfigController;
use App\Http\Controllers\Api\V1\Debate\DebateSessionActionController;
use App\Http\Controllers\Api\V1\Debate\DebateSessionController;
use App\Http\Controllers\Api\V1\Debate\DebateTopicController;
use App\Http\Controllers\Api\V1\Debate\DebateTurnController;
use App\Http\Controllers\Api\V1\Learning\CourseController;
use App\Http\Controllers\Api\V1\Learning\GamificationController;
use App\Http\Controllers\Api\V1\Learning\LeaderboardController;
use App\Http\Controllers\Api\V1\Learning\LessonAttemptController;
use App\Http\Controllers\Api\V1\Learning\LessonController;
use App\Http\Controllers\Api\V1\Learning\LessonExerciseController;
use App\Http\Controllers\Api\V1\Learning\ProgressController;
use App\Http\Controllers\Api\V1\Learning\SectionController;
use App\Http\Controllers\Api\V1\Learning\StreakController;
use App\Http\Controllers\Api\V1\Learning\StudentDashboardController;
use App\Http\Controllers\Api\V1\Presentation\PresentationSessionController;
use App\Http\Controllers\Api\V1\Profile\ProfileController;
use App\Http\Controllers\Api\V1\StudentNotificationController;
use App\Http\Middleware\EnsureAiConfigured;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

Route::get('/v1/courses', [CourseController::class, 'publicIndex'])
    ->middleware('throttle:api')
    ->name('api.v1.courses.index');

Route::prefix('v1/auth')->group(function (): void {
    Route::post('/register', RegisterController::class)
        ->middleware('throttle:register')
        ->name('api.v1.auth.register');

    Route::post('/login', LoginController::class)
        ->middleware('throttle:login')
        ->name('api.v1.auth.login');

    Route::post('/refresh', RefreshTokenController::class)
        ->middleware('throttle:refresh')
        ->name('api.v1.auth.refresh');

    Route::post('/forgot-password', ForgotPasswordController::class)
        ->middleware('throttle:forgot-password')
        ->name('api.v1.auth.password.email');

    Route::post('/reset-password', ResetPasswordController::class)
        ->middleware('throttle:reset-password')
        ->name('api.v1.auth.password.store');

    Route::get('/email/verify/{id}/{hash}', VerifyEmailController::class)
        ->middleware(['signed', 'throttle:verification'])
        ->name('verification.verify');

    Route::post('/email/verification-notification', SendEmailVerificationController::class)
        ->middleware(['auth:sanctum', 'active', 'throttle:verification-resend'])
        ->name('api.v1.auth.verification.send');

    Route::get('/social/google/redirect', SocialiteRedirectController::class)
        ->middleware('throttle:social')
        ->name('api.v1.auth.social.redirect');

    Route::get('/social/google/callback', SocialiteCallbackController::class)
        ->middleware('throttle:social')
        ->name('api.v1.auth.social.callback');

    Route::post('/social/exchange', SocialiteExchangeController::class)
        ->middleware('throttle:social')
        ->name('api.v1.auth.social.exchange');

    Route::post('/logout', LogoutController::class)
        ->middleware('throttle:api')
        ->name('api.v1.auth.logout');

    Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
        Route::get('/me', MeController::class)->name('api.v1.auth.me');
    });
});

Route::prefix('v1/notifications')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/', [StudentNotificationController::class, 'index'])->name('api.v1.notifications.index');
    Route::patch('/read-all', [StudentNotificationController::class, 'markAllRead'])->name('api.v1.notifications.read-all');
    Route::patch('/{notification}/read', [StudentNotificationController::class, 'markRead'])->name('api.v1.notifications.read');
});

Route::prefix('v1/ai')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::post('/chat', ChatController::class)
        ->middleware(['throttle:ai-chat', EnsureAiConfigured::class.':chat'])
        ->name('api.v1.ai.chat');

    Route::post('/feedback', FeedbackController::class)
        ->middleware(['throttle:ai-feedback', EnsureAiConfigured::class])
        ->name('api.v1.ai.feedback');

    Route::post('/presentation/evaluate', PresentationEvaluationController::class)
        ->middleware(['throttle:ai-feedback', EnsureAiConfigured::class])
        ->name('api.v1.ai.presentation.evaluate');

    Route::get('/conversations', ConversationIndexController::class)
        ->name('api.v1.ai.conversations.index');

    Route::get('/conversations/{conversation}/messages', ConversationMessagesController::class)
        ->name('api.v1.ai.conversations.messages');

    Route::delete('/conversations/{conversation}', ConversationDestroyController::class)
        ->name('api.v1.ai.conversations.destroy');
});

Route::prefix('v1/presentation')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/sessions', [PresentationSessionController::class, 'index'])
        ->name('api.v1.presentation.sessions.index');

    Route::get('/sessions/{id}', [PresentationSessionController::class, 'show'])
        ->name('api.v1.presentation.sessions.show');

    Route::post('/sessions/{id}/retry', [PresentationSessionController::class, 'retry'])
        ->middleware([EnsureAiConfigured::class, 'throttle:ai-feedback'])
        ->name('api.v1.presentation.sessions.retry');

    Route::get('/sessions/{id}/audio', [PresentationSessionController::class, 'streamAudio'])
        ->name('api.v1.presentation.sessions.audio');

    Route::delete('/sessions/{id}', [PresentationSessionController::class, 'destroy'])
        ->name('api.v1.presentation.sessions.destroy');
});

Route::prefix('v1/debate')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/topics', [DebateTopicController::class, 'index'])
        ->name('api.v1.debate.topics.index');

    Route::get('/config', [DebateConfigController::class, 'show'])
        ->name('api.v1.debate.config');

    Route::get('/sessions', [DebateSessionController::class, 'index'])
        ->name('api.v1.debate.sessions.index');

    Route::post('/sessions', [DebateSessionController::class, 'store'])
        ->middleware('throttle:debate-session')
        ->name('api.v1.debate.sessions.store');

    Route::get('/sessions/{id}', [DebateSessionController::class, 'show'])
        ->name('api.v1.debate.sessions.show');

    Route::post('/sessions/{id}/start', [DebateSessionActionController::class, 'start'])
        ->name('api.v1.debate.sessions.start');

    Route::post('/sessions/{id}/cancel', [DebateSessionActionController::class, 'cancel'])
        ->name('api.v1.debate.sessions.cancel');

    Route::delete('/sessions/{id}', [DebateSessionController::class, 'destroy'])
        ->name('api.v1.debate.sessions.destroy');

    Route::post('/sessions/{id}/turns', [DebateTurnController::class, 'submit'])
        ->middleware('throttle:debate-turn')
        ->name('api.v1.debate.turns.store');

    Route::post('/sessions/{id}/turns/skip', [DebateTurnController::class, 'skip'])
        ->middleware('throttle:debate-turn')
        ->name('api.v1.debate.turns.skip');

    Route::post('/sessions/{id}/turns/stream', [DebateTurnController::class, 'stream'])
        ->middleware(['throttle:debate-ai-stream', EnsureAiConfigured::class.':debate'])
        ->name('api.v1.debate.turns.stream');

    Route::post('/sessions/{id}/retry', [DebateSessionActionController::class, 'retry'])
        ->middleware(['throttle:debate-retry', EnsureAiConfigured::class.':debate'])
        ->name('api.v1.debate.sessions.retry');
});

Route::prefix('v1/admin')->middleware(['auth:sanctum', 'active', 'role:admin'])->group(function (): void {
    Route::get('/dashboard', AdminDashboardController::class)->name('api.v1.admin.dashboard');
    Route::apiResource('users', AdminUserController::class)->names('api.v1.admin.users');
    Route::patch('/users/{user}/status', [AdminUserController::class, 'updateStatus'])->name('api.v1.admin.users.status');
    Route::post('/users/{user}/reset-password', [AdminUserController::class, 'resetPassword'])->name('api.v1.admin.users.reset-password');

    // Curriculum Management
    Route::post('learning-assets', [AdminCurriculumController::class, 'uploadAsset'])->name('api.v1.admin.learning-assets.upload');
    Route::get('courses', [AdminCurriculumController::class, 'indexCourses'])->name('api.v1.admin.courses.index');
    Route::post('courses', [AdminCurriculumController::class, 'storeCourse'])->name('api.v1.admin.courses.store');
    Route::get('courses/{course}', [AdminCurriculumController::class, 'showCourse'])->name('api.v1.admin.courses.show');
    Route::match(['put', 'patch'], 'courses/{course}', [AdminCurriculumController::class, 'updateCourse'])->name('api.v1.admin.courses.update');
    Route::delete('courses/{course}', [AdminCurriculumController::class, 'destroyCourse'])->name('api.v1.admin.courses.destroy');

    Route::post('courses/{course}/sections', [AdminCurriculumController::class, 'storeSection'])->name('api.v1.admin.sections.store');
    Route::match(['put', 'patch'], 'sections/{section}', [AdminCurriculumController::class, 'updateSection'])->name('api.v1.admin.sections.update');
    Route::delete('sections/{section}', [AdminCurriculumController::class, 'destroySection'])->name('api.v1.admin.sections.destroy');

    Route::patch('lessons/reorder', [AdminCurriculumController::class, 'reorderLessons'])->name('api.v1.admin.lessons.reorder');
    Route::get('lessons', [AdminCurriculumController::class, 'indexLessons'])->name('api.v1.admin.lessons.index');
    Route::get('lessons/{lesson}', [AdminCurriculumController::class, 'showLesson'])->name('api.v1.admin.lessons.show');
    Route::post('sections/{section}/lessons', [AdminCurriculumController::class, 'storeLesson'])->name('api.v1.admin.lessons.store');
    Route::match(['put', 'patch'], 'lessons/{lesson}', [AdminCurriculumController::class, 'updateLesson'])->name('api.v1.admin.lessons.update');
    Route::delete('lessons/{lesson}', [AdminCurriculumController::class, 'destroyLesson'])->name('api.v1.admin.lessons.destroy');

    // AI Usage Monitoring
    Route::get('ai-usage', [AdminAiUsageController::class, 'index'])->name('api.v1.admin.ai-usage.index');
    Route::get('ai-usage/summary', [AdminAiUsageController::class, 'summary'])->name('api.v1.admin.ai-usage.summary');

    // Presentation Monitoring & Evaluation
    Route::get('presentations/stats', [AdminPresentationController::class, 'stats'])->name('api.v1.admin.presentations.stats');
    Route::get('presentations/export', [AdminPresentationController::class, 'export'])->name('api.v1.admin.presentations.export');
    Route::post('presentations/bulk-retry', [AdminPresentationController::class, 'bulkRetry'])->name('api.v1.admin.presentations.bulk-retry');
    Route::get('presentations', [AdminPresentationController::class, 'index'])->name('api.v1.admin.presentations.index');
    Route::get('presentations/{id}', [AdminPresentationController::class, 'show'])->name('api.v1.admin.presentations.show');
    Route::get('presentations/{id}/audio', [AdminPresentationController::class, 'streamAudio'])->name('api.v1.admin.presentations.audio');
    Route::post('presentations/{id}/retry', [AdminPresentationController::class, 'retry'])->name('api.v1.admin.presentations.retry');
    Route::delete('presentations/{id}', [AdminPresentationController::class, 'destroy'])->name('api.v1.admin.presentations.destroy');

    // Debate Practice Management
    Route::get('debate/sessions/stats', [AdminDebateSessionController::class, 'stats'])
        ->name('api.v1.admin.debate.sessions.stats');
    Route::get('debate/sessions/export', [AdminDebateSessionController::class, 'export'])
        ->name('api.v1.admin.debate.sessions.export');
    Route::post('debate/sessions/bulk-retry', [AdminDebateSessionController::class, 'bulkRetry'])
        ->name('api.v1.admin.debate.sessions.bulk-retry');
    Route::get('debate/sessions', [AdminDebateSessionController::class, 'index'])
        ->name('api.v1.admin.debate.sessions.index');
    Route::get('debate/sessions/{id}', [AdminDebateSessionController::class, 'show'])
        ->name('api.v1.admin.debate.sessions.show');
    Route::post('debate/sessions/{id}/retry', [AdminDebateSessionController::class, 'retry'])
        ->middleware([EnsureAiConfigured::class.':debate', 'throttle:debate-retry'])
        ->name('api.v1.admin.debate.sessions.retry');

    Route::get('debate/topics', [AdminDebateTopicController::class, 'index'])->name('api.v1.admin.debate.topics.index');
    Route::post('debate/topics', [AdminDebateTopicController::class, 'store'])->name('api.v1.admin.debate.topics.store');
    Route::match(['put', 'patch'], 'debate/topics/{topic}', [AdminDebateTopicController::class, 'update'])->name('api.v1.admin.debate.topics.update');
    Route::delete('debate/topics/{topic}', [AdminDebateTopicController::class, 'destroy'])->name('api.v1.admin.debate.topics.destroy');

    // Community Moderation
    Route::get('community/reports', [AdminCommunityReportController::class, 'index'])->name('api.v1.admin.community.reports.index');
    Route::post('community/reports/{report}/resolve', [AdminCommunityReportController::class, 'resolve'])->name('api.v1.admin.community.reports.resolve');
    Route::get('community/posts', [AdminCommunityPostController::class, 'index'])->name('api.v1.admin.community.posts.index');
    Route::get('community/posts/{post}/context', [AdminCommunityPostController::class, 'context'])->name('api.v1.admin.community.posts.context');
    Route::post('community/posts/{post}/moderate', [AdminCommunityPostController::class, 'moderate'])->name('api.v1.admin.community.posts.moderate');
});

Route::prefix('v1/community')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/feed', [CommunityFeedController::class, 'index'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.feed');

    Route::get('/suggestions', [CommunityFeedController::class, 'suggestions'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.suggestions');

    Route::get('/following', [CommunityFeedController::class, 'following'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.following');

    Route::get('/topics', [CommunityFeedController::class, 'topics'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.topics');

    Route::get('/trending', [CommunityFeedController::class, 'trending'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.trending');

    Route::get('/search', [CommunityFeedController::class, 'search'])
        ->middleware('throttle:community-search')
        ->name('api.v1.community.search');

    Route::post('/posts', [CommunityPostController::class, 'store'])
        ->middleware('throttle:community-post')
        ->name('api.v1.community.posts.store');

    Route::get('/posts/{post}', [CommunityPostController::class, 'show'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.posts.show');

    Route::get('/posts/{post}/media/{media}', [CommunityPostController::class, 'media'])
        ->whereNumber('media')
        ->middleware('throttle:community-read')
        ->name('api.v1.community.posts.media');

    Route::get('/posts/{post}/replies', [CommunityPostController::class, 'replies'])
        ->middleware('throttle:community-read')
        ->name('api.v1.community.posts.replies');

    Route::post('/posts/{post}/replies', [CommunityPostController::class, 'storeReply'])
        ->middleware('throttle:community-reply')
        ->name('api.v1.community.posts.replies.store');

    Route::delete('/posts/{post}', [CommunityPostController::class, 'destroy'])
        ->middleware('throttle:community-write')
        ->name('api.v1.community.posts.destroy');

    Route::post('/posts/{post}/report', [CommunityPostController::class, 'report'])
        ->middleware('throttle:community-report')
        ->name('api.v1.community.posts.report');

    Route::patch('/posts/{post}/hide-reply', [CommunityPostController::class, 'hideReply'])
        ->middleware('throttle:community-write')
        ->name('api.v1.community.posts.hide-reply');

    Route::post('/posts/{post}/reactions', [CommunityInteractionController::class, 'toggleReaction'])
        ->middleware('throttle:community-react')
        ->name('api.v1.community.posts.reactions');

    Route::post('/posts/{post}/repost', [CommunityInteractionController::class, 'toggleRepost'])
        ->middleware('throttle:community-react')
        ->name('api.v1.community.posts.repost');

    Route::post('/polls/{poll}/vote', [CommunityInteractionController::class, 'votePoll'])
        ->middleware('throttle:community-react')
        ->name('api.v1.community.polls.vote');

    Route::post('/users/{user}/follow', [CommunityInteractionController::class, 'toggleFollow'])
        ->middleware('throttle:community-react')
        ->name('api.v1.community.users.follow');
});

Route::prefix('v1/profile')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/me', [ProfileController::class, 'me'])->name('api.v1.profile.me');
    Route::put('/', [ProfileController::class, 'update'])->name('api.v1.profile.update');
    Route::post('/avatar', [ProfileController::class, 'uploadAvatar'])->name('api.v1.profile.avatar.upload');
    Route::delete('/avatar', [ProfileController::class, 'deleteAvatar'])->name('api.v1.profile.avatar.delete');
    Route::put('/password', [ProfileController::class, 'updatePassword'])
        ->middleware('throttle:profile-password')
        ->name('api.v1.profile.password.update');
    Route::get('/{username}', [ProfileController::class, 'show'])
        ->where('username', '[a-zA-Z0-9][a-zA-Z0-9_]{0,48}[a-zA-Z0-9]')
        ->name('api.v1.profile.show');
});

Route::prefix('v1/learning')->middleware(['auth:sanctum', 'active'])->group(function (): void {
    // Content & progress
    Route::get('/courses', [CourseController::class, 'index'])->name('api.v1.learning.courses.index');
    Route::get('/courses/{slug}', [CourseController::class, 'show'])->name('api.v1.learning.courses.show');
    Route::post('/courses/{slug}/enroll', [CourseController::class, 'enroll'])->name('api.v1.learning.courses.enroll');
    Route::get('/sections/{id}', [SectionController::class, 'show'])->whereNumber('id')->name('api.v1.learning.sections.show');
    Route::get('/lessons/{id}', [LessonController::class, 'show'])->whereNumber('id')->name('api.v1.learning.lessons.show');
    Route::get('/lessons/{id}/attempts', [LessonAttemptController::class, 'index'])->whereNumber('id')->name('api.v1.learning.lessons.attempts');
    Route::get('/progress', [ProgressController::class, 'index'])->name('api.v1.learning.progress');
    Route::get('/dashboard', StudentDashboardController::class)->name('api.v1.learning.dashboard');

    // Attempt submission
    Route::post('/lessons/{id}/attempt', [LessonAttemptController::class, 'store'])
        ->whereNumber('id')
        ->middleware('throttle:ai-feedback')
        ->name('api.v1.learning.lessons.attempt');

    Route::post('/lessons/{id}/check-answer', [LessonAttemptController::class, 'checkAnswer'])
        ->whereNumber('id')
        ->name('api.v1.learning.lessons.check-answer');

    // Post-lesson exercise (server-side grading, lives deducted per wrong answer)
    Route::post('/lessons/{id}/exercise/start', [LessonExerciseController::class, 'start'])
        ->whereNumber('id')
        ->name('api.v1.learning.lessons.exercise.start');
    Route::post('/lessons/{id}/exercise/answer', [LessonExerciseController::class, 'answer'])
        ->whereNumber('id')
        ->name('api.v1.learning.lessons.exercise.answer');
    Route::post('/lessons/{id}/exercise/finish', [LessonExerciseController::class, 'finish'])
        ->whereNumber('id')
        ->name('api.v1.learning.lessons.exercise.finish');

    // Gamification & streaks
    Route::get('/gamification', [GamificationController::class, 'show'])->name('api.v1.learning.gamification');
    Route::post('/lives/consume', [GamificationController::class, 'consumeLife'])->name('api.v1.learning.lives.consume');
    Route::get('/leaderboard', [LeaderboardController::class, 'index'])->name('api.v1.learning.leaderboard');
    Route::get('/streak', [StreakController::class, 'show'])->name('api.v1.learning.streak');
});
