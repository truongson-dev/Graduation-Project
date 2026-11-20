# Core Admin System — Design Spec (Optimized & Synchronized)

**Date:** 2026-11-20  
**Status:** Approved, Fully Synchronized & Production-Hardened  
**Scope:** Full-stack Core Admin Management System (Users & Roles, Curriculum Management, Presentations & AI Evaluation)

---

## 1. Overview & Goals

The SoftSkill AI platform requires a robust, secure, and production-ready **Core Admin Management System** aligned 100% with the existing codebase architecture (Laravel 12/13 REST API + React 19 SPA + Spatie Permission).

### 1.1 Phased Implementation Scope
- **Phase 1 (Core Admin — Current Implementation):**
  1. **Quản lý Người dùng & Phân quyền (Users & Roles):**
     - Account management with roles matching `RoleSeeder`: `student`, `instructor`, `admin`.
     - Account status management (`active`/`suspended`) with self-lock prevention.
     - Password reset with secure credential generation and automated revocation of stale `AuthRefreshToken` records.
     - Deep learner profile analytics (sessions, average scores, completed lessons, streaks).
  2. **Quản lý Nội dung Đào tạo (Curriculum Management):**
     - Relational model management: `LearningPath` (1 - n) -> `Section` (1 - n) -> `Lesson`.
     - Visual form editor supporting exact enum `LessonType` (`theory`, `quiz`, `writing`) matching `LessonContent` and `LessonAttemptService` schema (using `'correct'` integer key for quiz answers).
     - Distinct, complementary views in frontend:
       - `/admin/learning-paths`: Visual roadmap & structure management (Paths, Sections, Lesson ordering).
       - `/admin/lessons`: Master searchable & filterable table of all lessons across all sections with direct links to `LessonEditorModal`.
     - XP rewards, pass thresholds, and drag-and-drop reordering.
     - **Accidental Cascade Deletion Guard:** Enforce application-level check preventing deletion of lessons/sections if `UserLessonProgress` or `UserLessonAttempt` records exist.
  3. **Quản lý Phiên thuyết trình & Đánh giá AI (Presentations & AI Evaluation):**
     - Paginated presentation explorer with multi-criteria filtering (student, UUID, status, score range, date range).
     - Secure in-browser audio streaming (`/api/v1/admin/presentations/{id}/audio`).
     - Transcript with highlighted filler words, reusable 5-axis `PresentationRadarChart`, and reusable `PresentationWaveformPlayer` (no redundant audio player code).
     - Instructor evaluation notes (`instructor_notes`, `instructor_feedback_at`, `reviewed_by_id`) with `reviewedBy` BelongsTo relation.
     - On-demand AI retry queue (`EvaluatePresentationJob::dispatch($session)`).
  4. **Hợp nhất Shell, Route Guard & Dashboard Động:**
     - Unified `AdminShell.tsx` and `navItems` eliminating duplicates across `AdminDashboardPage` and `AdminManagementPages`.
     - Frontend `RequireAdmin` route guard redirecting unauthorized students to `/home`.
     - Replace hardcoded mock arrays (`recentSessions`, `activity`) with live backend aggregation in `AdminDashboardController` (including real active exercises count).
- **Phase 2 (Subsequent Scope):**
  - Community moderation, broadcast notifications, audit logs, and AI prompt configuration.

---

## 2. Architecture & Authentication

### 2.1 Sanctum Stateful SPA Authentication & Authorization
- **Transport Security:** Authenticates via Laravel Sanctum Stateful Session Cookies (`HttpOnly`), avoiding token storage in `localStorage` or `sessionStorage` and mitigating XSS token theft risks.
- **Backend Configuration:** `$middleware->statefulApi()` configured in `backend/bootstrap/app.php`.
- **Backend Authorization Guard:** Routes protected by `['auth:sanctum', 'role:admin']`. Non-admin requests receive `403 Forbidden`; unauthenticated requests receive `401 Unauthorized`.
- **Frontend Authorization Guard:** `RequireAdmin` component checking `user?.roles?.includes('admin')`. If not an admin, immediately redirects to `/home` before any API calls fire.
- **Frontend Client Configuration:** Pre-configured Axios instance (`frontend/src/core/api/client.ts`) with `withCredentials: true` and `withXSRFToken: true`.

### 2.2 System Architecture Diagram
```
[React 19 Admin Frontend]
       │
  Router Guard: <RequireAuth> + <RequireAdmin>
       │
       ├──> Axios Client (/api/v1/admin/*) [HttpOnly Session Cookie + X-XSRF-TOKEN]
       │
[Laravel 12/13 API Backend]
       │
  Middleware: ['auth:sanctum', 'role:admin']
       │
       ├── AdminDashboardController     ──> Dashboard Aggregation (KPIs, active exercises, live sessions, activity)
       ├── AdminUserController          ──> AdminUserService        ──> User / Roles ('student', 'instructor', 'admin')
       ├── AdminCurriculumController    ──> AdminCurriculumService  ──> LearningPath -> Section -> Lesson
       └── AdminPresentationController  ──> PresentationEvaluator   ──> PresentationSession (UUID) / Audio Storage
```

---

## 3. Database Schema & Data Models

### 3.1 Migration: Extend `presentation_sessions` Table
Add nullable fields to support instructor evaluation and audit tracking (using `instructor_*` to match `RoleSeeder` naming):
```php
Schema::table('presentation_sessions', function (Blueprint $table): void {
    $table->text('instructor_notes')->nullable()->after('actionable_tips');
    $table->timestamp('instructor_feedback_at')->nullable()->after('instructor_notes');
    $table->foreignId('reviewed_by_id')->nullable()->constrained('users')->nullOnDelete()->after('instructor_feedback_at');
});
```

Model relation in `PresentationSession.php`:
```php
public function reviewedBy(): BelongsTo
{
    return $this->belongsTo(User::class, 'reviewed_by_id');
}
```

### 3.2 Schema Definition: `lessons.content_json`
Enforce structured payload schemas aligning directly with `App\Enums\LessonType` (`theory`, `quiz`, `writing`), `frontend/src/features/learning/types/index.ts`, and `LessonAttemptService.php`:

- **`theory` (`LessonType::Theory`)**:
  ```json
  {
    "markdown": "## Lý thuyết giao tiếp...",
    "images": [
      { "url": "/images/sample.png", "alt": "Minh họa ngôn ngữ cơ thể" }
    ]
  }
  ```

- **`quiz` (`LessonType::Quiz`)**:
  *Note:* The correct option index MUST be keyed as `'correct'` (integer) to match `LessonAttemptService.php` (`$q['correct'] ?? 0`):
  ```json
  {
    "questions": [
      {
        "text": "Mục tiêu chính của phần mở đầu bài thuyết trình là gì?",
        "options": [
          "Gây ấn tượng ban đầu",
          "Đi thẳng vào chi tiết kỹ thuật",
          "Chào hỏi qua loa",
          "Đọc toàn bộ slide"
        ],
        "correct": 0,
        "explanation": "Phần mở đầu cần thu hút sự chú ý và thiết lập kết nối với khán giả."
      }
    ]
  }
  ```

- **`writing` (`LessonType::Writing`)**:
  Matches `AnswerGrader` arguments:
  ```json
  {
    "prompt": "Hãy viết một đoạn giới thiệu bản thân 150 từ trước hội đồng phỏng vấn.",
    "rubric": "Đánh giá theo 3 tiêu chí: Cấu trúc rõ ràng, thái độ tự tin, làm nổi bật điểm mạnh.",
    "sample_answer": "Kính chào quý hội đồng, tôi tên là...",
    "min_words": 50
  }
  ```

### 3.3 Relational Curriculum Structure
- `LearningPath`: Has many `Section` models ordered by `sort_order`.
- `Section`: Belongs to `LearningPath`, has many `Lesson` models ordered by `sort_order`.
- `Lesson`: Belongs to `Section`, holds `type` (`theory`, `quiz`, `writing`), `xp_reward`, `pass_threshold`, `content_json`.
- *Relational Primary*: Primary source of truth is `Section -> Lesson`.

---

## 4. RESTful API Endpoints Specification

### 4.1 Dashboard Analytics (`/api/v1/admin/dashboard`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/dashboard` | Aggregated stats: users, active exercises (`exercises.active`), presentations, AI averages, 7-day activity, 5 recent sessions, recent activity log | Admin |

### 4.2 Users & Roles Management (`/api/v1/admin/users`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/users` | Paginated users list with search (`name`/`email`), filter (`role`: `student`, `instructor`, `admin`; `status`: `active`, `suspended`) | Admin |
| `POST` | `/users` | Create new user (name, email, password, role assignment) | Admin |
| `GET` | `/users/{user}` | Detailed profile + personal learning statistics (sessions, avg score, completed lessons, streak) | Admin |
| `PUT` | `/users/{user}` | Update user name, email, and synced roles | Admin |
| `PATCH` | `/users/{user}/status` | Toggle status between `active` and `suspended` (with self-lock guard) | Admin |
| `POST` | `/users/{user}/reset-password` | Generate or set a new password, revoke stale `AuthRefreshToken` records, return credentials | Admin |

### 4.3 Curriculum Management (`/api/v1/admin/learning-paths` & related)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/learning-paths` | List all learning paths with sections and lesson counts | Admin |
| `POST` | `/learning-paths` | Create new learning path | Admin |
| `GET` | `/learning-paths/{learningPath}` | Get path details with its sections and lessons | Admin |
| `PUT` | `/learning-paths/{learningPath}` | Update learning path title, subtitle, and sort order | Admin |
| `DELETE` | `/learning-paths/{learningPath}` | Remove path (guarded: rejects if active learner progress exists) | Admin |
| `POST` | `/learning-paths/{learningPath}/sections` | Create new section within a learning path | Admin |
| `PUT` | `/sections/{section}` | Update section title and subtitle | Admin |
| `DELETE` | `/sections/{section}` | Remove section (guarded: rejects if any lesson has progress) | Admin |
| `GET` | `/lessons` | Master list of all lessons with keyword search and type filter (for `/admin/lessons`) | Admin |
| `GET` | `/lessons/{lesson}` | Get full lesson content for editing in modal | Admin |
| `POST` | `/sections/{section}/lessons` | Create new lesson with typed `content_json` validation | Admin |
| `PUT` | `/lessons/{lesson}` | Update lesson metadata and structured content | Admin |
| `DELETE` | `/lessons/{lesson}` | Delete lesson (guarded: rejects with 422 if progress or attempts exist) | Admin |
| `PATCH` | `/lessons/reorder` | Update `sort_order` sequence for a list of lessons | Admin |

### 4.4 Presentations & AI Evaluation (`/api/v1/admin/presentations`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/presentations` | Paginated sessions list (filters: `student`, `status`, `score_range`, `date_range`) | Admin |
| `GET` | `/presentations/{id}` | Full session metrics, transcript with fillers, AI rubrics, and instructor notes (UUID bound) | Admin |
| `GET` | `/presentations/{id}/audio` | Stream recorded `.webm`/`.mp3` audio file (`Accept-Ranges: bytes`) | Admin |
| `PATCH` | `/presentations/{id}/feedback` | Submit or update `instructor_notes` and review timestamp | Admin |
| `POST` | `/presentations/{id}/retry` | Re-queue session for AI re-evaluation via `EvaluatePresentationJob::dispatch($session)` | Admin |

---

## 5. Frontend Architecture & UI/UX Design

Consolidate and organize features cleanly under `frontend/src/features/admin/`:

```
frontend/src/features/admin/
├── api/
│   ├── admin.ts                 # Central barrel file re-exporting all hooks and typed endpoints
│   ├── adminDashboard.ts        # React Query hooks for dashboard metrics and live activity
│   ├── adminUsers.ts            # React Query hooks for user CRUD, status, password reset, detail
│   ├── adminCurriculum.ts       # React Query hooks for paths, sections, lessons, and reordering
│   └── adminPresentations.ts    # React Query hooks for presentation sessions, audio, feedback, retry
├── components/
│   ├── AdminShell.tsx           # Single unified responsive sidebar, topbar, user badge, and navigation
│   ├── AdminToolbar.tsx         # Shared filter toolbar with search input, dropdowns, and action buttons
│   ├── ConfirmDialog.tsx        # Danger confirmation modal (delete, suspend, password reset)
│   └── PaginationBar.tsx        # Unified pagination controls
├── pages/
│   ├── AdminDashboardPage.tsx   # Dashboard with live KPI cards, activity chart, real recent sessions
│   ├── AdminUsersPage.tsx       # User management table with live search and status filters
│   ├── AdminCurriculumPage.tsx  # Path & Section tree management (/admin/learning-paths)
│   ├── AdminLessonsPage.tsx     # Master searchable lessons directory (/admin/lessons)
│   └── AdminPresentationsPage.tsx # Presentation session monitoring and evaluation page
├── users/
│   ├── UserFormModal.tsx        # Modal to create/edit user and roles ('student', 'instructor', 'admin')
│   ├── ResetPasswordModal.tsx   # Modal to generate & copy secure random password
│   └── UserDetailDrawer.tsx     # Slide-over drawer with learner KPIs & recent session history
├── curriculum/
│   ├── SectionModal.tsx         # Modal to create/edit section title & subtitle
│   └── LessonEditorModal/       # Dynamic visual lesson authoring modal
│       ├── LessonEditorModal.tsx
│       ├── TheoryForm.tsx       # Markdown editor with preview & image manager
│       ├── QuizForm.tsx         # Question builder (text, options, correct answer radio, explanation)
│       └── WritingForm.tsx      # Essay prompt, evaluation rubric, sample answer, word bounds
└── presentations/
    ├── PresentationFilters.tsx  # Search by student, status dropdown, score slider, date range
    └── PresentationDetailModal/ # Comprehensive evaluation modal
        ├── PresentationDetailModal.tsx
        ├── TranscriptView.tsx       # Transcript with highlighted filler words
        ├── TeacherNotesForm.tsx     # Instructor feedback editor & "Retry AI" button
        │                            # Direct reuse of PresentationWaveformPlayer
        └──                          # Direct reuse of PresentationRadarChart
```

### 5.1 Route Mapping in `frontend/src/router/index.tsx`
- `<RequireAuth>` wraps all authenticated routes.
- `<RequireAdmin>` wraps all `/admin/*` routes.
- `/admin` -> `AdminDashboardPage`
- `/admin/users` -> `AdminUsersPage`
- `/admin/learning-paths` -> `AdminCurriculumPage` (Roadmap tree view)
- `/admin/lessons` -> `AdminLessonsPage` (Master lesson repository)
- `/admin/presentations` -> `AdminPresentationsPage`

---

## 6. Defensive Rules, Security & Guardrails

1. **Admin Self-Lock Prevention:**
   The backend validator strictly prevents an authenticated administrator from updating their own status to `suspended` or revoking their own `admin` role.
2. **Audio File Streaming Safeguards:**
   Verify file existence via `Storage::disk('local')->exists()` before streaming. If missing, return a standard 404 JSON response (`Tệp ghi âm không tồn tại`) instead of path leakage or 500 fatal errors.
3. **Curriculum Deletion Protection (Cascade Shield):**
   Before deleting a `Lesson` or `Section`, verify that no `UserLessonProgress` or `UserLessonAttempt` exists for it. If records exist, return `422 Unprocessable Entity` (`Không thể xóa vì đã có học viên làm bài`) to prevent destructive cascading data loss.
4. **Stale Session Revocation:**
   Upon password reset by an administrator, automatically delete all existing `AuthRefreshToken` records for the targeted user to force immediate re-authentication.
5. **Database Transaction Boundaries:**
   Enclose curriculum reordering and cascade operations within `DB::transaction()`.
6. **Input Sanitization:**
   Sanitize markdown texts, quiz explanations, and instructor notes to prevent Stored XSS attacks.

---

## 7. Testing & Verification Strategy

### 7.1 Backend Pest Tests
- `tests/Feature/Admin/AdminSecurityTest.php`: Assert 401 for unauthenticated and 403 for `student` role on all `/v1/admin/*` routes.
- `tests/Feature/Admin/AdminDashboardTest.php`: Assert dashboard returns live aggregates (including active exercises), recent sessions, and 7-day activity.
- `tests/Feature/Admin/AdminUserTest.php`: Validate user listing, filtering, creation, role sync (`student`, `instructor`, `admin`), self-lock rejection (422), password reset with token revocation, and user analytics detail.
- `tests/Feature/Admin/AdminCurriculumTest.php`: Test path/section/lesson CRUD, structural validation of `content_json` (`theory`, `quiz` with `'correct'` key, `writing`), deletion cascade guards (422 rejection), and reordering.
- `tests/Feature/Admin/AdminPresentationTest.php`: Verify session listing with filters, audio streaming response (UUID), saving instructor notes, and dispatching `EvaluatePresentationJob`.

### 7.2 Frontend Vitest Tests
- `AdminDashboardPage.test.tsx`: Verify rendering of KPI cards and live recent session list.
- `AdminUsersPage.test.tsx`: Verify table render, debounced search filtering, modal open, and drawer display.
- `AdminCurriculumPage.test.tsx`: Test roadmap tree rendering, section add, and drag-and-drop.
- `AdminLessonsPage.test.tsx`: Test master lesson table and filtering.
- `LessonEditorModal.test.tsx`: Test form switching (`theory` vs `quiz` vs `writing`) and payload validation.
- `AdminPresentationsPage.test.tsx`: Test list filters, detail modal rendering with waveform audio controls and radar chart, and feedback saving.
- `RequireAdmin.test.tsx`: Verify non-admin students are redirected to `/home`.
