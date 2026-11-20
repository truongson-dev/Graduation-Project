# Core Admin System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a complete, secure, and production-ready Core Admin Management System across Backend (Laravel 12/13 API + Sanctum + Spatie Permission) and Frontend (React 19 SPA + Tailwind CSS + TanStack Query) to manage users, curriculums, and monitor AI presentation evaluations.

**Architecture:** 
- Backend leverages RESTful controllers, domain service layers, strict FormRequest validations, and database cascade shields.
- Frontend organizes features into modular directories under `features/admin/`, protected by a dedicated `<RequireAdmin>` route guard and sharing a unified responsive `AdminShell`.
- Direct reuse of existing high-value components (`PresentationWaveformPlayer`, `PresentationRadarChart`) eliminates code duplication.

**Tech Stack:** 
- Backend: PHP 8.3+, Laravel 12/13, Laravel Sanctum (Stateful Cookie Session), Spatie Laravel Permission, Pest PHP.
- Frontend: React 19, TypeScript, Vite, Tailwind CSS, TanStack Query (React Query v5), Lucide React, Vitest.

**Spec:** [docs/superpowers/specs/2026-11-20-admin-core-system-design.md](file:///d:/Android-APP/softskill/docs/superpowers/specs/2026-11-20-admin-core-system-design.md)

## Global Constraints
- Authentication MUST use Sanctum Stateful Session Cookies (`withCredentials: true`, `withXSRFToken: true`); do NOT store tokens in `localStorage`.
- Roles MUST strictly match `RoleSeeder`: `'student'`, `'instructor'`, `'admin'`.
- Lesson types MUST strictly match enum `LessonType`: `'theory'`, `'quiz'`, `'writing'`.
- Quiz questions in `content_json['questions']` MUST use `'correct': int` (0-indexed) matching `LessonAttemptService.php`.
- Do NOT delete lessons or sections if `UserLessonProgress` or `UserLessonAttempt` records exist; return `422 Unprocessable Entity`.
- Do NOT allow an administrator to suspend their own account or revoke their own admin role; return `422 Unprocessable Entity`.
- Do NOT build a redundant audio waveform player; reuse `frontend/src/features/presentation/components/PresentationWaveformPlayer.tsx`.
- All backend test commands use `php artisan test --filter=...` or Pest. All frontend test commands use `pnpm test ...`.

---

## File Structure Map

### Backend Files to Create or Modify
- `backend/database/migrations/2026_11_20_000001_add_instructor_feedback_to_presentation_sessions_table.php` (New)
- `backend/app/Models/PresentationSession.php` (Modify: add `instructor_notes`, `instructor_feedback_at`, `reviewed_by_id` fillables and `reviewedBy` relation)
- `backend/app/Http/Controllers/Api/V1/Admin/AdminDashboardController.php` (Modify: compute active exercises, pending feedback, recent sessions, real activity)
- `backend/app/Http/Controllers/Api/V1/Admin/AdminUserController.php` (Modify: add `store`, `update`, `resetPassword`)
- `backend/app/Services/Admin/AdminUserService.php` (New: user listing, creation, role sync, self-lock guard, password reset, analytics)
- `backend/app/Http/Requests/Admin/StoreAdminUserRequest.php` (New)
- `backend/app/Http/Requests/Admin/UpdateAdminUserRequest.php` (New)
- `backend/app/Http/Requests/Admin/ResetUserPasswordRequest.php` (New)
- `backend/app/Http/Resources/AdminUserDetailResource.php` (New)
- `backend/app/Http/Controllers/Api/V1/Admin/AdminCurriculumController.php` (New: path, section, lesson management & reordering)
- `backend/app/Services/Admin/AdminCurriculumService.php` (New: validation, relational persistence, deletion cascade shield)
- `backend/app/Http/Requests/Admin/StoreLearningPathRequest.php` (New)
- `backend/app/Http/Requests/Admin/UpdateLearningPathRequest.php` (New)
- `backend/app/Http/Requests/Admin/StoreSectionRequest.php` (New)
- `backend/app/Http/Requests/Admin/UpdateSectionRequest.php` (New)
- `backend/app/Http/Requests/Admin/StoreLessonRequest.php` (New)
- `backend/app/Http/Requests/Admin/UpdateLessonRequest.php` (New)
- `backend/app/Http/Requests/Admin/ReorderLessonsRequest.php` (New)
- `backend/app/Http/Controllers/Api/V1/Admin/AdminPresentationController.php` (New: index with filters, show, audio stream, feedback, retry)
- `backend/app/Http/Resources/AdminPresentationResource.php` (New)
- `backend/routes/api.php` (Modify: register all `/v1/admin/*` routes)
- `backend/tests/Feature/Admin/AdminSecurityTest.php` (New)
- `backend/tests/Feature/Admin/AdminDashboardTest.php` (New)
- `backend/tests/Feature/Admin/AdminUserTest.php` (New)
- `backend/tests/Feature/Admin/AdminCurriculumTest.php` (New)
- `backend/tests/Feature/Admin/AdminPresentationTest.php` (New)

### Frontend Files to Create or Modify
- `frontend/src/core/api/client.ts` (Modify: extend `endpoints.admin`)
- `frontend/src/router/index.tsx` (Modify: add `RequireAdmin` guard and wire `/admin/learning-paths` & `/admin/lessons`)
- `frontend/src/features/admin/components/RequireAdmin.tsx` (New)
- `frontend/src/features/admin/components/AdminShell.tsx` (New: unified sidebar, topbar, navItems)
- `frontend/src/features/admin/components/AdminToolbar.tsx` (New)
- `frontend/src/features/admin/components/ConfirmDialog.tsx` (New)
- `frontend/src/features/admin/components/PaginationBar.tsx` (New)
- `frontend/src/features/admin/api/adminDashboard.ts` (New)
- `frontend/src/features/admin/api/adminUsers.ts` (New)
- `frontend/src/features/admin/api/adminCurriculum.ts` (New)
- `frontend/src/features/admin/api/adminPresentations.ts` (New)
- `frontend/src/features/admin/api/admin.ts` (Modify: re-export all hooks and endpoints)
- `frontend/src/features/admin/pages/AdminDashboardPage.tsx` (Modify: use live hooks, eliminate hardcoded arrays)
- `frontend/src/features/admin/pages/AdminUsersPage.tsx` (New/Replace: table, filters, drawer, modals)
- `frontend/src/features/admin/users/UserFormModal.tsx` (New)
- `frontend/src/features/admin/users/ResetPasswordModal.tsx` (New)
- `frontend/src/features/admin/users/UserDetailDrawer.tsx` (New)
- `frontend/src/features/admin/pages/AdminCurriculumPage.tsx` (New: path & section hierarchy with drag/drop)
- `frontend/src/features/admin/pages/AdminLessonsPage.tsx` (New: master searchable lesson repository)
- `frontend/src/features/admin/curriculum/SectionModal.tsx` (New)
- `frontend/src/features/admin/curriculum/LessonEditorModal/LessonEditorModal.tsx` (New)
- `frontend/src/features/admin/curriculum/LessonEditorModal/TheoryForm.tsx` (New)
- `frontend/src/features/admin/curriculum/LessonEditorModal/QuizForm.tsx` (New)
- `frontend/src/features/admin/curriculum/LessonEditorModal/WritingForm.tsx` (New)
- `frontend/src/features/admin/pages/AdminPresentationsPage.tsx` (New: session explorer, filters)
- `frontend/src/features/admin/presentations/PresentationFilters.tsx` (New)
- `frontend/src/features/admin/presentations/PresentationDetailModal.tsx` (New: audio player, transcript, radar, feedback)
- `frontend/src/features/admin/presentations/TeacherNotesForm.tsx` (New)
- `frontend/src/features/admin/pages/AdminManagementPages.tsx` (Modify/Deprecate: cleanly redirect/re-export)

---

## Tasks

### Task 1: Database Migration & PresentationSession Model Extension

**Files:**
- Create: `backend/database/migrations/2026_11_20_000001_add_instructor_feedback_to_presentation_sessions_table.php`
- Modify: `backend/app/Models/PresentationSession.php`
- Test: `backend/tests/Feature/Admin/AdminModelTest.php`

**Interfaces:**
- Produces: columns `instructor_notes` (text, nullable), `instructor_feedback_at` (timestamp, nullable), `reviewed_by_id` (foreignId to users, nullable).
- Produces: `PresentationSession::reviewedBy(): BelongsTo<User, PresentationSession>`.

- [ ] **Step 1: Write the failing model test**

Create `backend/tests/Feature/Admin/AdminModelTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_presentation_session_has_instructor_feedback_fields_and_relation(): void
    {
        $admin = User::factory()->create();
        $student = User::factory()->create();

        $session = PresentationSession::create([
            'id' => (string) \Illuminate\Support\Str::uuid(),
            'user_id' => $student->id,
            'status' => 'completed',
            'title' => 'Pitch luyện tập',
            'instructor_notes' => 'Cần cải thiện tốc độ nói ở phần mở đầu.',
            'instructor_feedback_at' => now(),
            'reviewed_by_id' => $admin->id,
        ]);

        $this->assertEquals('Cần cải thiện tốc độ nói ở phần mở đầu.', $session->instructor_notes);
        $this->assertNotNull($session->instructor_feedback_at);
        $this->assertTrue($session->reviewedBy->is($admin));
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php backend/artisan test --filter=AdminModelTest`  
Expected: FAIL (unknown column `instructor_notes` or relation `reviewedBy`).

- [ ] **Step 3: Create migration and update model**

Create `backend/database/migrations/2026_11_20_000001_add_instructor_feedback_to_presentation_sessions_table.php`:
```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('presentation_sessions', function (Blueprint $table): void {
            $table->text('instructor_notes')->nullable()->after('actionable_tips');
            $table->timestamp('instructor_feedback_at')->nullable()->after('instructor_notes');
            $table->foreignId('reviewed_by_id')->nullable()->constrained('users')->nullOnDelete()->after('instructor_feedback_at');
        });
    }

    public function down(): void
    {
        Schema::table('presentation_sessions', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('reviewed_by_id');
            $table->dropColumn(['instructor_notes', 'instructor_feedback_at']);
        });
    }
};
```

In `backend/app/Models/PresentationSession.php`, add `'instructor_notes'`, `'instructor_feedback_at'`, `'reviewed_by_id'` to `$fillable`. Add `'instructor_feedback_at' => 'datetime'` to `casts()`. Add relationship:
```php
public function reviewedBy(): BelongsTo
{
    return $this->belongsTo(User::class, 'reviewed_by_id');
}
```

- [ ] **Step 4: Run migration and test to verify it passes**

Run: `php backend/artisan test --filter=AdminModelTest`  
Expected: PASS (1 test, 3 assertions).

- [ ] **Step 5: Commit**

```bash
git add backend/database/migrations/ backend/app/Models/PresentationSession.php backend/tests/Feature/Admin/AdminModelTest.php
git commit -m "feat(backend): add instructor feedback fields and relation to presentation sessions"
```

---

### Task 2: Backend Admin Security & User Management API

**Files:**
- Create: `backend/app/Services/Admin/AdminUserService.php`
- Create: `backend/app/Http/Requests/Admin/StoreAdminUserRequest.php`
- Create: `backend/app/Http/Requests/Admin/UpdateAdminUserRequest.php`
- Create: `backend/app/Http/Requests/Admin/ResetUserPasswordRequest.php`
- Create: `backend/app/Http/Resources/AdminUserDetailResource.php`
- Modify: `backend/app/Http/Controllers/Api/V1/Admin/AdminUserController.php`
- Modify: `backend/routes/api.php`
- Create: `backend/tests/Feature/Admin/AdminSecurityTest.php`
- Create: `backend/tests/Feature/Admin/AdminUserTest.php`

**Interfaces:**
- Produces: `POST /api/v1/admin/users`, `PUT /api/v1/admin/users/{user}`, `POST /api/v1/admin/users/{user}/reset-password`.
- Produces: `AdminUserDetailResource` returning user attributes + `analytics: { total_sessions, average_score, completed_lessons, current_streak }`.
- Enforces: 401 for guests, 403 for `student`/`instructor` on `/v1/admin/*`.
- Enforces: 422 if an admin attempts to suspend their own account or revoke their own admin role.

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/Feature/Admin/AdminSecurityTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('student', 'web');
        Role::findOrCreate('instructor', 'web');
        Role::findOrCreate('admin', 'web');
    }

    public function test_unauthenticated_user_cannot_access_admin_endpoints(): void
    {
        $response = $this->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(401);
    }

    public function test_student_cannot_access_admin_endpoints(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');

        $response = $this->actingAs($student)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_instructor_cannot_access_admin_endpoints(): void
    {
        $instructor = User::factory()->create();
        $instructor->assignRole('instructor');

        $response = $this->actingAs($instructor)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }
}
```

Create `backend/tests/Feature/Admin/AdminUserTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Models\AuthRefreshToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('student', 'web');
        Role::findOrCreate('instructor', 'web');
        Role::findOrCreate('admin', 'web');

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');
    }

    public function test_admin_can_create_user_with_role(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/v1/admin/users', [
            'name' => 'Nguyễn Giảng Viên',
            'email' => 'instructor@skillbridge.vn',
            'password' => 'Password123!',
            'role' => 'instructor',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('users', ['email' => 'instructor@skillbridge.vn']);
        $user = User::where('email', 'instructor@skillbridge.vn')->first();
        $this->assertTrue($user->hasRole('instructor'));
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_admin_cannot_suspend_themselves(): void
    {
        $response = $this->actingAs($this->admin)->patchJson("/api/v1/admin/users/{$this->admin->id}/status", [
            'status' => 'suspended',
        ]);

        $response->assertStatus(422);
    }

    public function test_admin_can_reset_user_password_and_revokes_refresh_tokens(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        AuthRefreshToken::factory()->create(['user_id' => $student->id]);

        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/users/{$student->id}/reset-password", [
            'password' => 'NewSecurePass123!',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseMissing('auth_refresh_tokens', ['user_id' => $student->id]);
        $this->assertTrue(\Illuminate\Support\Facades\Hash::check('NewSecurePass123!', $student->fresh()->password));
    }
}
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `php backend/artisan test --filter=AdminUserTest`  
Expected: FAIL (route or methods not defined).

- [ ] **Step 3: Implement `AdminUserService` and `AdminUserController`**

Create `backend/app/Services/Admin/AdminUserService.php`:
```php
<?php

namespace App\Services\Admin;

use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class AdminUserService
{
    public function createUser(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'status' => 'active',
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();
        $user->syncRoles([$data['role']]);

        return $user;
    }

    public function updateUser(User $user, array $data, User $actor): User
    {
        if ($user->is($actor) && isset($data['role']) && $data['role'] !== 'admin') {
            throw new UnprocessableEntityHttpException('Bạn không thể tự hạ quyền Admin của chính mình.');
        }

        $user->update([
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
        ]);

        if (isset($data['role'])) {
            $user->syncRoles([$data['role']]);
        }

        return $user;
    }

    public function resetPassword(User $user, ?string $newPassword = null): string
    {
        $password = $newPassword ?: Str::password(10, letters: true, numbers: true, symbols: false);

        $user->forceFill([
            'password' => Hash::make($password),
        ])->save();

        $user->refreshTokens()->delete();

        return $password;
    }

    public function getUserAnalytics(User $user): array
    {
        $completedSessions = PresentationSession::where('user_id', $user->id)->where('status', 'completed');
        $streak = UserDailyStreak::where('user_id', $user->id)->first();

        return [
            'total_sessions' => $completedSessions->count(),
            'average_score' => round((float) ($completedSessions->avg('overall_score') ?? 0), 1),
            'completed_lessons' => UserLessonProgress::where('user_id', $user->id)->where('status', 'passed')->count(),
            'current_streak' => $streak?->current_streak ?? 0,
        ];
    }
}
```

Create FormRequests:
- `backend/app/Http/Requests/Admin/StoreAdminUserRequest.php`: validates `name` (required, max 120), `email` (required, email, unique:users), `password` (required, min 8), `role` (required, in:student,instructor,admin).
- `backend/app/Http/Requests/Admin/UpdateAdminUserRequest.php`: validates `name` (sometimes, max 120), `email` (sometimes, email, unique:users ignore user), `role` (sometimes, in:student,instructor,admin).
- `backend/app/Http/Requests/Admin/ResetUserPasswordRequest.php`: validates `password` (nullable, min 8).
- `backend/app/Http/Resources/AdminUserDetailResource.php`: wraps `AdminUserResource` and appends `'analytics' => $analytics`.

Update `backend/app/Http/Controllers/Api/V1/Admin/AdminUserController.php` with `store`, `update`, `show`, `resetPassword`, injecting `AdminUserService`.
Update `backend/routes/api.php` under `v1/admin` with:
```php
Route::apiResource('users', AdminUserController::class);
Route::post('users/{user}/reset-password', [AdminUserController::class, 'resetPassword'])->name('api.v1.admin.users.reset-password');
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `php backend/artisan test --filter=AdminSecurityTest`  
Run: `php backend/artisan test --filter=AdminUserTest`  
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add backend/app/Services/Admin/AdminUserService.php backend/app/Http/Requests/Admin/ backend/app/Http/Resources/AdminUserDetailResource.php backend/app/Http/Controllers/Api/V1/Admin/AdminUserController.php backend/routes/api.php backend/tests/Feature/Admin/
git commit -m "feat(backend): implement admin user management API with role sync and password reset"
```

---

### Task 3: Backend Curriculum Management API & Cascade Protection

**Files:**
- Create: `backend/app/Services/Admin/AdminCurriculumService.php`
- Create: `backend/app/Http/Requests/Admin/StoreLearningPathRequest.php`
- Create: `backend/app/Http/Requests/Admin/UpdateLearningPathRequest.php`
- Create: `backend/app/Http/Requests/Admin/StoreSectionRequest.php`
- Create: `backend/app/Http/Requests/Admin/UpdateSectionRequest.php`
- Create: `backend/app/Http/Requests/Admin/StoreLessonRequest.php`
- Create: `backend/app/Http/Requests/Admin/UpdateLessonRequest.php`
- Create: `backend/app/Http/Requests/Admin/ReorderLessonsRequest.php`
- Create: `backend/app/Http/Controllers/Api/V1/Admin/AdminCurriculumController.php`
- Modify: `backend/routes/api.php`
- Create: `backend/tests/Feature/Admin/AdminCurriculumTest.php`

**Interfaces:**
- Produces endpoints:
  - `GET /api/v1/admin/learning-paths`
  - `POST /api/v1/admin/learning-paths`
  - `GET /api/v1/admin/learning-paths/{learningPath}`
  - `PUT /api/v1/admin/learning-paths/{learningPath}`
  - `DELETE /api/v1/admin/learning-paths/{learningPath}`
  - `POST /api/v1/admin/learning-paths/{learningPath}/sections`
  - `PUT /api/v1/admin/sections/{section}`
  - `DELETE /api/v1/admin/sections/{section}`
  - `GET /api/v1/admin/lessons` (master list with search/filter)
  - `GET /api/v1/admin/lessons/{lesson}`
  - `POST /api/v1/admin/sections/{section}/lessons`
  - `PUT /api/v1/admin/lessons/{lesson}`
  - `DELETE /api/v1/admin/lessons/{lesson}`
  - `PATCH /api/v1/admin/lessons/reorder`
- Enforces: 422 Unprocessable Entity if deleting a lesson/section that has associated `UserLessonProgress` or `UserLessonAttempt`.
- Enforces: Quiz `content_json` must contain `'correct'` (integer).

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/Feature/Admin/AdminCurriculumTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Enums\LessonType;
use App\Models\LearningPath;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\User;
use App\Models\UserLessonProgress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminCurriculumTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected LearningPath $path;
    protected Section $section;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('admin', 'web');
        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->path = LearningPath::create([
            'title' => 'Giao tiếp cơ bản',
            'slug' => 'giao-tiep-co-ban',
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $this->section = Section::create([
            'learning_path_id' => $this->path->id,
            'title' => 'Phần 1: Nhập môn',
            'sort_order' => 1,
        ]);
    }

    public function test_admin_can_create_quiz_lesson_with_correct_key(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Trắc nghiệm giao tiếp',
            'type' => 'quiz',
            'sort_order' => 1,
            'pass_threshold' => 70,
            'xp_reward' => 20,
            'content_json' => [
                'questions' => [
                    [
                        'text' => 'Lắng nghe chủ động là gì?',
                        'options' => ['Ngắt lời liên tục', 'Tập trung chú ý vào người nói', 'Không phản hồi', 'Nhìn đi chỗ khác'],
                        'correct' => 1,
                        'explanation' => 'Lắng nghe chủ động cần tập trung cao độ và thấu hiểu.',
                    ],
                ],
            ],
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('lessons', ['title' => 'Trắc nghiệm giao tiếp']);
    }

    public function test_admin_cannot_delete_lesson_with_existing_progress(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học quan trọng',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        $student = User::factory()->create();
        UserLessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'status' => 'passed',
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/lessons/{$lesson->id}");
        $response->assertStatus(422);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id]);
    }

    public function test_admin_can_reorder_lessons(): void
    {
        $lesson1 = Lesson::create(['section_id' => $this->section->id, 'title' => 'Bài 1', 'type' => LessonType::Theory, 'sort_order' => 1]);
        $lesson2 = Lesson::create(['section_id' => $this->section->id, 'title' => 'Bài 2', 'type' => LessonType::Theory, 'sort_order' => 2]);

        $response = $this->actingAs($this->admin)->patchJson('/api/v1/admin/lessons/reorder', [
            'orders' => [
                ['id' => $lesson1->id, 'sort_order' => 2],
                ['id' => $lesson2->id, 'sort_order' => 1],
            ],
        ]);

        $response->assertStatus(200);
        $this->assertEquals(2, $lesson1->fresh()->sort_order);
        $this->assertEquals(1, $lesson2->fresh()->sort_order);
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php backend/artisan test --filter=AdminCurriculumTest`  
Expected: FAIL (endpoints not found).

- [ ] **Step 3: Implement `AdminCurriculumService` and `AdminCurriculumController`**

Create `backend/app/Services/Admin/AdminCurriculumService.php` to handle:
- CRUD for `LearningPath`, `Section`, and `Lesson`.
- `validateContent(string $type, array $contentJson)`: enforces `'correct'` in quiz items, `'markdown'` in theory, `'prompt'` in writing.
- `deleteLesson(Lesson $lesson)`: checks `$lesson->progress()->exists() || $lesson->attempts()->exists()` -> throws 422 if true.
- `deleteSection(Section $section)`: checks if any child lesson has progress -> throws 422 if true.
- `reorderLessons(array $orders)`: executes within `DB::transaction()`.

Create FormRequests:
- `StoreLearningPathRequest`, `UpdateLearningPathRequest`, `StoreSectionRequest`, `UpdateSectionRequest`, `StoreLessonRequest`, `UpdateLessonRequest`, `ReorderLessonsRequest`.

Create `backend/app/Http/Controllers/Api/V1/Admin/AdminCurriculumController.php` with all endpoint handlers.

Update `backend/routes/api.php` under `v1/admin`:
```php
Route::get('learning-paths', [AdminCurriculumController::class, 'indexPaths'])->name('api.v1.admin.learning-paths.index');
Route::post('learning-paths', [AdminCurriculumController::class, 'storePath'])->name('api.v1.admin.learning-paths.store');
Route::get('learning-paths/{learningPath}', [AdminCurriculumController::class, 'showPath'])->name('api.v1.admin.learning-paths.show');
Route::put('learning-paths/{learningPath}', [AdminCurriculumController::class, 'updatePath'])->name('api.v1.admin.learning-paths.update');
Route::delete('learning-paths/{learningPath}', [AdminCurriculumController::class, 'destroyPath'])->name('api.v1.admin.learning-paths.destroy');

Route::post('learning-paths/{learningPath}/sections', [AdminCurriculumController::class, 'storeSection'])->name('api.v1.admin.sections.store');
Route::put('sections/{section}', [AdminCurriculumController::class, 'updateSection'])->name('api.v1.admin.sections.update');
Route::delete('sections/{section}', [AdminCurriculumController::class, 'destroySection'])->name('api.v1.admin.sections.destroy');

Route::get('lessons', [AdminCurriculumController::class, 'indexLessons'])->name('api.v1.admin.lessons.index');
Route::get('lessons/{lesson}', [AdminCurriculumController::class, 'showLesson'])->name('api.v1.admin.lessons.show');
Route::post('sections/{section}/lessons', [AdminCurriculumController::class, 'storeLesson'])->name('api.v1.admin.lessons.store');
Route::put('lessons/{lesson}', [AdminCurriculumController::class, 'updateLesson'])->name('api.v1.admin.lessons.update');
Route::delete('lessons/{lesson}', [AdminCurriculumController::class, 'destroyLesson'])->name('api.v1.admin.lessons.destroy');
Route::patch('lessons/reorder', [AdminCurriculumController::class, 'reorderLessons'])->name('api.v1.admin.lessons.reorder');
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `php backend/artisan test --filter=AdminCurriculumTest`  
Expected: PASS (all tests green).

- [ ] **Step 5: Commit**

```bash
git add backend/app/Services/Admin/AdminCurriculumService.php backend/app/Http/Controllers/Api/V1/Admin/AdminCurriculumController.php backend/app/Http/Requests/Admin/ backend/routes/api.php backend/tests/Feature/Admin/AdminCurriculumTest.php
git commit -m "feat(backend): implement admin curriculum management API with cascade deletion guard"
```

---

### Task 4: Backend Presentation Monitoring & Evaluation API

**Files:**
- Create: `backend/app/Http/Controllers/Api/V1/Admin/AdminPresentationController.php`
- Create: `backend/app/Http/Resources/AdminPresentationResource.php`
- Modify: `backend/routes/api.php`
- Create: `backend/tests/Feature/Admin/AdminPresentationTest.php`

**Interfaces:**
- Produces: `GET /api/v1/admin/presentations`, `GET /api/v1/admin/presentations/{id}`, `GET /api/v1/admin/presentations/{id}/audio`, `PATCH /api/v1/admin/presentations/{id}/feedback`, `POST /api/v1/admin/presentations/{id}/retry`.
- Handles: UUID parameter binding for `{id}`.
- Dispatches: `EvaluatePresentationJob::dispatch($session)`.

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/Feature/Admin/AdminPresentationTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Jobs\EvaluatePresentationJob;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminPresentationTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $student;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('admin', 'web');
        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->student = User::factory()->create();
    }

    public function test_admin_can_list_and_filter_presentations(): void
    {
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình mẫu',
            'status' => 'completed',
            'overall_score' => 85,
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/presentations?search=mẫu&status=completed');
        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data'));
    }

    public function test_admin_can_save_instructor_feedback(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình',
            'status' => 'completed',
        ]);

        $response = $this->actingAs($this->admin)->patchJson("/api/v1/admin/presentations/{$session->id}/feedback", [
            'instructor_notes' => 'Ngắt nghỉ tốt, phát âm rõ ràng.',
        ]);

        $response->assertStatus(200);
        $this->assertEquals('Ngắt nghỉ tốt, phát âm rõ ràng.', $session->fresh()->instructor_notes);
        $this->assertTrue($session->fresh()->reviewedBy->is($this->admin));
    }

    public function test_admin_can_retry_ai_evaluation(): void
    {
        Queue::fake();

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình lỗi',
            'status' => 'failed',
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/presentations/{$session->id}/retry");
        $response->assertStatus(202);

        Queue::assertPushed(EvaluatePresentationJob::class);
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php backend/artisan test --filter=AdminPresentationTest`  
Expected: FAIL (controller/routes missing).

- [ ] **Step 3: Implement `AdminPresentationController` and Resource**

Create `backend/app/Http/Resources/AdminPresentationResource.php`: returns all metric fields, student detail, audio stream URL `/api/v1/admin/presentations/{$this->id}/audio`, and reviewer info.

Create `backend/app/Http/Controllers/Api/V1/Admin/AdminPresentationController.php`:
- `index`: filter by student name/email, status, score range, date range; paginated.
- `show($id)`: `PresentationSession::with(['user', 'reviewedBy'])->findOrFail($id)`.
- `streamAudio($id)`: streams audio from `Storage::disk('local')` if exists, returns 404 JSON if missing.
- `updateFeedback(Request $request, $id)`: validates `instructor_notes` (required, string, max 2000), updates notes, sets `instructor_feedback_at = now()`, `reviewed_by_id = $request->user()->id`.
- `retry($id)`: resets status to `'processing'`, clears error, dispatches `EvaluatePresentationJob::dispatch($session)`.

Register routes in `backend/routes/api.php` under `v1/admin`:
```php
Route::get('presentations', [AdminPresentationController::class, 'index'])->name('api.v1.admin.presentations.index');
Route::get('presentations/{id}', [AdminPresentationController::class, 'show'])->name('api.v1.admin.presentations.show');
Route::get('presentations/{id}/audio', [AdminPresentationController::class, 'streamAudio'])->name('api.v1.admin.presentations.audio');
Route::patch('presentations/{id}/feedback', [AdminPresentationController::class, 'updateFeedback'])->name('api.v1.admin.presentations.feedback');
Route::post('presentations/{id}/retry', [AdminPresentationController::class, 'retry'])->name('api.v1.admin.presentations.retry');
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `php backend/artisan test --filter=AdminPresentationTest`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/Http/Controllers/Api/V1/Admin/AdminPresentationController.php backend/app/Http/Resources/AdminPresentationResource.php backend/routes/api.php backend/tests/Feature/Admin/AdminPresentationTest.php
git commit -m "feat(backend): implement admin presentation monitoring and evaluation API"
```

---

### Task 5: Backend Admin Dashboard Aggregation

**Files:**
- Modify: `backend/app/Http/Controllers/Api/V1/Admin/AdminDashboardController.php`
- Create: `backend/tests/Feature/Admin/AdminDashboardTest.php`

**Interfaces:**
- Produces: `GET /api/v1/admin/dashboard` returning real active exercises count, pending feedback count, recent 5 sessions with student details, and 7-day activity.

- [ ] **Step 1: Write the failing test**

Create `backend/tests/Feature/Admin/AdminDashboardTest.php`:
```php
<?php

namespace Tests\Feature\Admin;

use App\Models\Lesson;
use App\Models\PresentationSession;
use App\Models\Section;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_returns_real_aggregates_and_recent_sessions(): void
    {
        Role::findOrCreate('admin', 'web');
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $student = User::factory()->create();
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'title' => 'Pitch hoàn thành',
            'status' => 'completed',
            'overall_score' => 90,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'data' => [
                'users',
                'exercises' => ['active', 'total'],
                'presentations',
                'ai',
                'pending_feedback',
                'recent_sessions',
                'activity',
            ],
        ]);
        $this->assertEquals(1, $response->json('data.pending_feedback'));
        $this->assertCount(1, $response->json('data.recent_sessions'));
    }
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `php backend/artisan test --filter=AdminDashboardTest`  
Expected: FAIL (missing `exercises`, `recent_sessions`).

- [ ] **Step 3: Update `AdminDashboardController.php`**

Update `backend/app/Http/Controllers/Api/V1/Admin/AdminDashboardController.php` to include:
```php
'exercises' => [
    'active' => Lesson::query()->count(),
    'total' => Lesson::query()->count(),
],
'pending_feedback' => (clone $completed)->whereNull('instructor_notes')->count(),
'recent_sessions' => PresentationSession::query()
    ->with('user:id,name,email,avatar_url')
    ->latest()
    ->take(5)
    ->get()
    ->map(fn ($s) => [
        'id' => $s->id,
        'student_name' => $s->user?->name ?? 'Vô danh',
        'title' => $s->title ?? 'Không tiêu đề',
        'overall_score' => $s->overall_score ? "{$s->overall_score}/100" : '—',
        'status' => $s->status,
        'created_at' => $s->created_at?->diffForHumans() ?? '—',
    ]),
```

- [ ] **Step 4: Run test to verify it passes**

Run: `php backend/artisan test --filter=AdminDashboardTest`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/app/Http/Controllers/Api/V1/Admin/AdminDashboardController.php backend/tests/Feature/Admin/AdminDashboardTest.php
git commit -m "feat(backend): populate live dashboard metrics, active exercises, and recent sessions"
```

---

### Task 6: Frontend Route Guard & Core Admin Shell

**Files:**
- Create: `frontend/src/features/admin/components/RequireAdmin.tsx`
- Create: `frontend/src/features/admin/components/RequireAdmin.test.tsx`
- Create: `frontend/src/features/admin/components/AdminShell.tsx`
- Create: `frontend/src/features/admin/components/AdminToolbar.tsx`
- Create: `frontend/src/features/admin/components/ConfirmDialog.tsx`
- Create: `frontend/src/features/admin/components/PaginationBar.tsx`
- Modify: `frontend/src/router/index.tsx`
- Modify: `frontend/src/core/api/client.ts`

**Interfaces:**
- Produces: `<RequireAdmin>` component that redirects non-admins to `/home`.
- Produces: `<AdminShell title="..." description="..." action={...}>` with unified collapsible sidebar, brandmark, user profile, and active menu highlight.
- Extends: `endpoints.admin` in `client.ts` with all user, curriculum, and presentation URLs.

- [ ] **Step 1: Write the failing test for `RequireAdmin`**

Create `frontend/src/features/admin/components/RequireAdmin.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { RequireAdmin } from './RequireAdmin';

vi.mock('@/features/auth/api/auth', () => ({
  useMe: vi.fn(),
}));

import { useMe } from '@/features/auth/api/auth';

describe('RequireAdmin', () => {
  it('redirects student to /home', () => {
    vi.mocked(useMe).mockReturnValue({
      data: { id: 1, name: 'Student A', roles: ['student'] },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<RequireAdmin><div>Admin Content</div></RequireAdmin>} />
          <Route path="/home" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });

  it('allows admin into /admin', () => {
    vi.mocked(useMe).mockReturnValue({
      data: { id: 2, name: 'Admin User', roles: ['admin'] },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/admin" element={<RequireAdmin><div>Admin Content</div></RequireAdmin>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test RequireAdmin.test.tsx`  
Expected: FAIL (module not found).

- [ ] **Step 3: Implement `RequireAdmin` and Shared Admin Components**

Create `frontend/src/features/admin/components/RequireAdmin.tsx`:
```tsx
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useMe } from '@/features/auth/api/auth';
import { PageSkeleton } from '@/components/layout/PageSkeleton';

export function RequireAdmin({ children }: { children: ReactNode }) {
  const me = useMe();

  if (me.isPending) {
    return <PageSkeleton />;
  }

  if (me.isError || !me.data?.roles?.includes('admin')) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
}
```

Create `frontend/src/features/admin/components/AdminShell.tsx`:
- Export `adminNavItems` (Dashboard, Users, Lessons, Learning Paths, Presentations).
- Render sidebar, header, user avatar with initial letters, logout action, responsive drawer toggle.

Create `frontend/src/features/admin/components/AdminToolbar.tsx`, `ConfirmDialog.tsx`, and `PaginationBar.tsx`.

Update `frontend/src/core/api/client.ts` with all admin endpoints.

Update `frontend/src/router/index.tsx` wrapping `/admin/*` routes inside `<RequireAdmin>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test RequireAdmin.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/admin/components/ frontend/src/core/api/client.ts frontend/src/router/index.tsx
git commit -m "feat(frontend): add RequireAdmin route guard and unified AdminShell components"
```

---

### Task 7: Frontend Admin Dashboard Page

**Files:**
- Create: `frontend/src/features/admin/api/adminDashboard.ts`
- Modify: `frontend/src/features/admin/pages/AdminDashboardPage.tsx`
- Create: `frontend/src/features/admin/pages/AdminDashboardPage.test.tsx`

**Interfaces:**
- Produces: `useAdminDashboard()` hook fetching real data from `endpoints.admin.dashboard`.
- Renders: Live KPI cards, active exercises, recent sessions table without mock arrays.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/features/admin/pages/AdminDashboardPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from './AdminDashboardPage';

vi.mock('../api/adminDashboard', () => ({
  useAdminDashboard: vi.fn(),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { name: 'Admin Master', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminDashboard } from '../api/adminDashboard';

describe('AdminDashboardPage', () => {
  it('renders live stats and recent sessions from API', () => {
    vi.mocked(useAdminDashboard).mockReturnValue({
      data: {
        users: { total: 150, active_today: 45 },
        exercises: { active: 32, total: 32 },
        presentations: { total: 80, completed: 75 },
        ai: { average_score: 84.5, average_words_per_minute: 130, average_fillers: 3, average_eye_contact: 80, average_posture: 85 },
        pending_feedback: 5,
        recent_sessions: [
          { id: 'uuid-1', student_name: 'Trần Văn Nam', title: 'Pitch dự án', overall_score: '88/100', status: 'completed', created_at: '5 phút trước' }
        ],
        activity: [{ date: '2026-11-20', sessions: 5, active_users: 12 }],
      },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Admin Master')).toBeInTheDocument();
    expect(screen.getByText('Trần Văn Nam')).toBeInTheDocument();
    expect(screen.getByText('Pitch dự án')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test AdminDashboardPage.test.tsx`  
Expected: FAIL (module or export missing).

- [ ] **Step 3: Implement `adminDashboard.ts` and update `AdminDashboardPage.tsx`**

Create `frontend/src/features/admin/api/adminDashboard.ts` with React Query query `['admin', 'dashboard']`.
Refactor `AdminDashboardPage.tsx`:
- Import `<AdminShell>` from `../components/AdminShell`.
- Map `liveStats` using `dashboard.data.exercises.active` (no `—`).
- Replace hardcoded `recentSessions` with `dashboard.data.recent_sessions`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test AdminDashboardPage.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/admin/api/adminDashboard.ts frontend/src/features/admin/pages/AdminDashboardPage.tsx frontend/src/features/admin/pages/AdminDashboardPage.test.tsx
git commit -m "feat(frontend): connect AdminDashboardPage to live aggregated metrics and recent sessions"
```

---

### Task 8: Frontend User Management

**Files:**
- Create: `frontend/src/features/admin/api/adminUsers.ts`
- Create: `frontend/src/features/admin/users/UserFormModal.tsx`
- Create: `frontend/src/features/admin/users/ResetPasswordModal.tsx`
- Create: `frontend/src/features/admin/users/UserDetailDrawer.tsx`
- Create: `frontend/src/features/admin/pages/AdminUsersPage.tsx`
- Create: `frontend/src/features/admin/pages/AdminUsersPage.test.tsx`

**Interfaces:**
- Produces: User directory with debounced search, status filter, role pills (`student`, `instructor`, `admin`), action dropdown (Edit, Reset password, Toggle status, View drawer).
- Modal: `UserFormModal` creates/edits user and role.
- Modal: `ResetPasswordModal` generates secure password with 1-click copy.
- Drawer: `UserDetailDrawer` displays learner statistics (sessions, avg score, streak).

- [ ] **Step 1: Write the failing test**

Create `frontend/src/features/admin/pages/AdminUsersPage.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminUsersPage } from './AdminUsersPage';

vi.mock('../api/adminUsers', () => ({
  useAdminUsers: vi.fn(),
  useCreateAdminUser: () => ({ mutate: vi.fn() }),
  useUpdateAdminUser: () => ({ mutate: vi.fn() }),
  useUpdateAdminUserStatus: () => ({ mutate: vi.fn() }),
  useResetAdminUserPassword: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminUsers } from '../api/adminUsers';

describe('AdminUsersPage', () => {
  it('renders user list and opens create user modal', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [
          { id: 10, name: 'Lê Hoàng Nam', email: 'nam@skillbridge.vn', roles: ['student'], status: 'active', created_at: '2026-11-01' }
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Lê Hoàng Nam')).toBeInTheDocument();
    expect(screen.getByText('nam@skillbridge.vn')).toBeInTheDocument();

    const addBtn = screen.getByRole('button', { name: /Thêm người dùng/i });
    fireEvent.click(addBtn);

    expect(screen.getByText(/Thêm người dùng mới/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test AdminUsersPage.test.tsx`  
Expected: FAIL (files missing).

- [ ] **Step 3: Implement User components and hooks**

Create `frontend/src/features/admin/api/adminUsers.ts`:
- Hooks: `useAdminUsers(params)`, `useAdminUserDetail(id)`, `useCreateAdminUser()`, `useUpdateAdminUser()`, `useUpdateAdminUserStatus()`, `useResetAdminUserPassword()`.

Create `frontend/src/features/admin/users/UserFormModal.tsx`:
- Inputs: Name, Email, Password (only when creating), Role select (`student`, `instructor`, `admin`).

Create `frontend/src/features/admin/users/ResetPasswordModal.tsx`:
- Allows typing new password or auto-generates 10-char string; copy-to-clipboard button.

Create `frontend/src/features/admin/users/UserDetailDrawer.tsx`:
- Slide-over panel displaying learner KPIs (sessions, average score, completed lessons, streak) and recent practice items.

Create `frontend/src/features/admin/pages/AdminUsersPage.tsx` using `<AdminShell>`, `<AdminToolbar>`, `<PaginationBar>`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test AdminUsersPage.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/admin/api/adminUsers.ts frontend/src/features/admin/users/ frontend/src/features/admin/pages/AdminUsersPage.tsx frontend/src/features/admin/pages/AdminUsersPage.test.tsx
git commit -m "feat(frontend): implement comprehensive admin user management and detail drawer"
```

---

### Task 9: Frontend Curriculum & Dynamic Lesson Editor

**Files:**
- Create: `frontend/src/features/admin/api/adminCurriculum.ts`
- Create: `frontend/src/features/admin/curriculum/SectionModal.tsx`
- Create: `frontend/src/features/admin/curriculum/LessonEditorModal/TheoryForm.tsx`
- Create: `frontend/src/features/admin/curriculum/LessonEditorModal/QuizForm.tsx`
- Create: `frontend/src/features/admin/curriculum/LessonEditorModal/WritingForm.tsx`
- Create: `frontend/src/features/admin/curriculum/LessonEditorModal/LessonEditorModal.tsx`
- Create: `frontend/src/features/admin/pages/AdminCurriculumPage.tsx`
- Create: `frontend/src/features/admin/pages/AdminLessonsPage.tsx`
- Create: `frontend/src/features/admin/curriculum/LessonEditorModal/LessonEditorModal.test.tsx`

**Interfaces:**
- Produces: `/admin/learning-paths` (tree view of paths and sections with reordering) and `/admin/lessons` (master searchable table of lessons).
- `QuizForm.tsx`: saves questions with `'correct'` (integer) matching backend.
- `TheoryForm.tsx`: Markdown input with live preview.
- `WritingForm.tsx`: Prompt, rubric, sample answer, minimum words.

- [ ] **Step 1: Write the failing test for LessonEditorModal**

Create `frontend/src/features/admin/curriculum/LessonEditorModal/LessonEditorModal.test.tsx`:
```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonEditorModal } from './LessonEditorModal';

describe('LessonEditorModal', () => {
  it('dynamically switches forms between theory, quiz, and writing', () => {
    const onSave = vi.fn();

    render(
      <LessonEditorModal
        isOpen={true}
        onClose={vi.fn()}
        onSave={onSave}
        sectionId={1}
      />
    );

    // Default theory
    expect(screen.getByText(/Nội dung lý thuyết/i)).toBeInTheDocument();

    // Switch to Quiz
    const typeSelect = screen.getByLabelText(/Loại bài học/i);
    fireEvent.change(typeSelect, { target: { value: 'quiz' } });

    expect(screen.getByText(/Danh sách câu hỏi trắc nghiệm/i)).toBeInTheDocument();

    // Switch to Writing
    fireEvent.change(typeSelect, { target: { value: 'writing' } });
    expect(screen.getByText(/Đề bài thực hành viết/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test LessonEditorModal.test.tsx`  
Expected: FAIL (components missing).

- [ ] **Step 3: Implement Curriculum Components & Pages**

Create `frontend/src/features/admin/api/adminCurriculum.ts`:
- Hooks for paths, sections, lessons, reorder mutation.

Create `TheoryForm.tsx`, `QuizForm.tsx` (using `'correct'` key for radio button selection), and `WritingForm.tsx`.

Create `LessonEditorModal.tsx` orchestrating the sub-forms and validating payloads.

Create `frontend/src/features/admin/pages/AdminCurriculumPage.tsx`:
- Accordion tree (Learning Path -> Sections -> Lessons) with up/down reorder buttons.

Create `frontend/src/features/admin/pages/AdminLessonsPage.tsx`:
- Master list of all lessons with search, type filter pill, and edit button.

Update `frontend/src/router/index.tsx` routing `/admin/learning-paths` to `AdminCurriculumPage` and `/admin/lessons` to `AdminLessonsPage`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test LessonEditorModal.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/admin/api/adminCurriculum.ts frontend/src/features/admin/curriculum/ frontend/src/features/admin/pages/AdminCurriculumPage.tsx frontend/src/features/admin/pages/AdminLessonsPage.tsx
git commit -m "feat(frontend): implement visual lesson editor and curriculum management pages"
```

---

### Task 10: Frontend Presentation Monitoring & Feedback

**Files:**
- Create: `frontend/src/features/admin/api/adminPresentations.ts`
- Create: `frontend/src/features/admin/presentations/PresentationFilters.tsx`
- Create: `frontend/src/features/admin/presentations/TeacherNotesForm.tsx`
- Create: `frontend/src/features/admin/presentations/PresentationDetailModal.tsx`
- Create: `frontend/src/features/admin/pages/AdminPresentationsPage.tsx`
- Create: `frontend/src/features/admin/pages/AdminPresentationsPage.test.tsx`

**Interfaces:**
- Produces: Presentation session explorer with search, status filters, score slider, date range picker.
- Modal: Displays student metadata, transcript with highlighted filler words, directly reuses `PresentationWaveformPlayer` and `PresentationRadarChart`, instructor notes form, and "Retry AI" button.

- [ ] **Step 1: Write the failing test**

Create `frontend/src/features/admin/pages/AdminPresentationsPage.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminPresentationsPage } from './AdminPresentationsPage';

vi.mock('../api/adminPresentations', () => ({
  useAdminPresentations: vi.fn(),
  useSubmitInstructorFeedback: () => ({ mutate: vi.fn() }),
  useRetryAdminPresentationAi: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminPresentations } from '../api/adminPresentations';

describe('AdminPresentationsPage', () => {
  it('renders presentations table and status badges', () => {
    vi.mocked(useAdminPresentations).mockReturnValue({
      data: {
        data: [
          {
            id: 'uuid-101',
            student: { name: 'Phạm Thu Trang' },
            title: 'Thuyết trình sản phẩm',
            overall_score: 91,
            status: 'completed',
            created_at: '2026-11-19',
          }
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminPresentationsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Phạm Thu Trang')).toBeInTheDocument();
    expect(screen.getByText('Thuyết trình sản phẩm')).toBeInTheDocument();
    expect(screen.getByText('91/100')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pnpm test AdminPresentationsPage.test.tsx`  
Expected: FAIL.

- [ ] **Step 3: Implement Presentation components and hook**

Create `frontend/src/features/admin/api/adminPresentations.ts`:
- Hooks: `useAdminPresentations`, `useAdminPresentationDetail`, `useSubmitInstructorFeedback`, `useRetryAdminPresentationAi`.

Create `frontend/src/features/admin/presentations/PresentationFilters.tsx`.

Create `frontend/src/features/admin/presentations/TeacherNotesForm.tsx`:
- Textarea for instructor comments, submit button, and "Chấm lại bằng AI" button.

Create `frontend/src/features/admin/presentations/PresentationDetailModal.tsx`:
- Directly renders `PresentationWaveformPlayer` with `audioUrl={getAdminPresentationAudioUrl(session.id)}`.
- Directly renders `PresentationRadarChart` with scores.
- Renders transcript with filler words highlighted.
- Renders `TeacherNotesForm`.

Create `frontend/src/features/admin/pages/AdminPresentationsPage.tsx` using `<AdminShell>`.

Update `frontend/src/router/index.tsx` routing `/admin/presentations` to `AdminPresentationsPage`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm test AdminPresentationsPage.test.tsx`  
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/features/admin/api/adminPresentations.ts frontend/src/features/admin/presentations/ frontend/src/features/admin/pages/AdminPresentationsPage.tsx frontend/src/features/admin/pages/AdminPresentationsPage.test.tsx
git commit -m "feat(frontend): implement presentation monitoring with waveform audio, radar metrics, and instructor feedback"
```

---

### Task 11: End-to-End Verification & Build Check

**Files:**
- Modify: `frontend/src/features/admin/api/admin.ts` (re-export clean barrel)
- Modify: `backend/database/seeders/DatabaseSeeder.php` (ensure admin and roles are seeded)

**Interfaces:**
- Verifies: Full backend test suite passes (`php artisan test`).
- Verifies: Full frontend test suite passes (`pnpm test`).
- Verifies: Production build completes with zero errors (`pnpm build`).

- [ ] **Step 1: Update barrel exports in `frontend/src/features/admin/api/admin.ts`**

Export all hooks from `adminDashboard.ts`, `adminUsers.ts`, `adminCurriculum.ts`, and `adminPresentations.ts`.

- [ ] **Step 2: Run full backend test suite**

Run: `php backend/artisan test`  
Expected: All tests PASS.

- [ ] **Step 3: Run full frontend test suite**

Run: `pnpm --filter frontend test:run` or `pnpm test`  
Expected: All tests PASS.

- [ ] **Step 4: Run frontend production build**

Run: `pnpm --filter frontend build`  
Expected: Vite build succeeds with zero TypeScript or bundling errors.

- [ ] **Step 5: Commit final integration**

```bash
git add frontend/src/features/admin/ backend/
git commit -m "chore: verify end-to-end admin system integration, test suite, and production build"
```
