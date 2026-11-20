# Core Admin System — Design Spec

**Date:** 2026-11-20  
**Status:** Approved & Ready for Planning  
**Scope:** Full-stack Core Admin Management System (Users & Roles, Curriculum & Visual Lesson Editor, Presentations & AI Evaluation)

---

## 1. Overview & Goals

The SoftSkill AI platform requires a robust, intuitive, and secure **Core Admin Management System** to manage users, curriculums, and monitor AI presentation evaluations.

### 1.1 Phased Implementation Strategy
- **Phase 1 (Current Scope - Core Admin):**
  1. **Quản lý Người dùng & Phân quyền (Users & Roles):** Account creation, role assignment (`student`, `teacher`, `admin`), account status toggling (`active`/`suspended`), password reset, and personal learning analytics.
  2. **Quản lý Lộ trình & Bài học (Curriculum & Visual Lesson Editor):** Structural management of Learning Paths and Sections, visual form-based authoring of Lessons (`theory`, `quiz`, `speech_practice`), XP rewards, pass thresholds, and drag-and-drop reordering.
  3. **Quản lý Phiên thuyết trình & Đánh giá AI (Presentations & AI Evaluation):** Multi-filter session exploration, in-browser audio playback, transcript with filler word highlights, 5-metric AI radar chart, teacher feedback notes, and on-demand AI retry evaluation.
- **Phase 2 (Subsequent Scope):**
  - Community moderation (posts/comments review), system-wide notifications, audit logs, and AI model/provider settings.

---

## 2. Architecture & Authentication

### 2.1 Sanctum Stateful SPA Authentication
- **Transport Security:** Authenticates via Laravel Sanctum Stateful Session Cookies (`HttpOnly`), avoiding token storage in `localStorage` or `sessionStorage` and mitigating XSS token theft risks.
- **Backend Configuration:** `$middleware->statefulApi()` configured in `backend/bootstrap/app.php`.
- **Frontend Configuration:** Pre-configured Axios instance (`frontend/src/core/api/client.ts`) with `withCredentials: true` and `withXSRFToken: true`.
- **Authorization Guard:** Routes protected by `['auth:sanctum', 'role:admin']`. Unauthorized requests receive `401 Unauthorized` (unauthenticated) or `403 Forbidden` (non-admin).

### 2.2 System Flow Diagram
```
[React 19 Admin Frontend]
       │
       ├──> Axios Client (/api/v1/admin/*) [HttpOnly Session Cookie + X-XSRF-TOKEN]
       │
[Laravel 12/13 API Backend]
       │
  Middleware: ['auth:sanctum', 'role:admin']
       │
       ├── AdminUserController       ──> AdminUserService        ──> User / Roles
       ├── AdminCurriculumController ──> AdminCurriculumService ──> LearningPath / Section / Lesson
       └── AdminPresentationController ─> PresentationEvaluator ──> PresentationSession / Audio Storage
```

---

## 3. Database Schema & Data Models

### 3.1 Migration: Extend `presentation_sessions` Table
Add nullable fields to support instructor review and evaluation tracking:
```php
Schema::table('presentation_sessions', function (Blueprint $table): void {
    $table->text('teacher_notes')->nullable()->after('actionable_tips');
    $table->timestamp('teacher_feedback_at')->nullable()->after('teacher_notes');
    $table->foreignId('reviewed_by_id')->nullable()->constrained('users')->nullOnDelete()->after('teacher_feedback_at');
});
```

### 3.2 Schema Definition: `lessons.content_json`
Enforce structured payload schemas per `LessonType`:
- **`theory`**:
  ```json
  {
    "markdown_content": "## Nội dung lý thuyết...",
    "key_takeaways": ["Điểm cốt lõi 1", "Điểm cốt lõi 2"],
    "reading_time_minutes": 5
  }
  ```
- **`quiz`**:
  ```json
  {
    "questions": [
      {
        "id": "q-1",
        "question": "Mục tiêu chính của phần mở đầu bài thuyết trình là gì?",
        "options": ["Gây ấn tượng ban đầu", "Đi thẳng vào chi tiết kỹ thuật", "Chào hỏi qua loa", "Đọc toàn bộ slide"],
        "correct_index": 0,
        "explanation": "Phần mở đầu cần thu hút sự chú ý và thiết lập kết nối với khán giả."
      }
    ]
  }
  ```
- **`speech_practice`**:
  ```json
  {
    "prompt": "Hãy giới thiệu bản thân trong vòng 60 giây trước nhà tuyển dụng.",
    "sample_script": "Xin chào ban tuyển dụng, tôi tên là...",
    "target_duration_seconds": 60,
    "min_wpm": 110,
    "max_wpm": 150
  }
  ```

---

## 4. RESTful API Endpoints Specification

### 4.1 Users & Roles Management (`/api/v1/admin/users`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/` | Paginated users list with search (`name`/`email`), filter (`role`, `status`) | Admin |
| `POST` | `/` | Create new user with hashed password & role assignment | Admin |
| `GET` | `/{user}` | Detailed profile + personal learning statistics (sessions, avg score, streak) | Admin |
| `PUT` | `/{user}` | Update user name, email, and synced roles | Admin |
| `PATCH` | `/{user}/status` | Toggle status between `active` and `suspended` (with self-lock guard) | Admin |
| `POST` | `/{user}/reset-password` | Generate or set a new password, returning credentials for distribution | Admin |

### 4.2 Curriculum & Lessons Management (`/api/v1/admin/curriculum`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/learning-paths` | List all learning paths with sections and lesson counts | Admin |
| `POST` | `/learning-paths` | Create new learning path | Admin |
| `PUT` | `/learning-paths/{path}` | Update learning path title, subtitle, and sort order | Admin |
| `DELETE` | `/learning-paths/{path}` | Remove learning path (prevent deletion if active progress exists) | Admin |
| `POST` | `/sections` | Create new section within a learning path | Admin |
| `PUT` | `/sections/{section}` | Update section title and description | Admin |
| `DELETE` | `/sections/{section}` | Remove section | Admin |
| `GET` | `/lessons/{lesson}` | Get full lesson content for editing in modal | Admin |
| `POST` | `/sections/{section}/lessons` | Create new lesson with typed `content_json` validation | Admin |
| `PUT` | `/lessons/{lesson}` | Update lesson metadata and structured content | Admin |
| `DELETE` | `/lessons/{lesson}` | Delete lesson | Admin |
| `PATCH` | `/lessons/reorder` | Update `sort_order` sequence for a list of lessons | Admin |

### 4.3 Presentations & AI Evaluation (`/api/v1/admin/presentations`)
| Method | Path | Description | Access |
|---|---|---|---|
| `GET` | `/` | Paginated sessions list (filters: `student`, `status`, `score_range`, `date_range`) | Admin |
| `GET` | `/{id}` | Full session metrics, transcript with fillers, AI rubrics, and teacher notes | Admin |
| `GET` | `/{id}/audio` | Stream recorded `.webm`/`.mp3` audio file (`Accept-Ranges: bytes`) | Admin |
| `PATCH` | `/{id}/feedback` | Submit or update instructor `teacher_notes` and review timestamp | Admin |
| `POST` | `/{id}/retry` | Re-queue session for AI re-evaluation via `PresentationEvaluator` | Admin |

---

## 5. Frontend Architecture & UI/UX Design

Organize features cleanly under `frontend/src/features/admin/`:

```
frontend/src/features/admin/
├── api/
│   ├── adminUsers.ts            # React Query hooks for user CRUD & stats
│   ├── adminCurriculum.ts       # React Query hooks for paths, sections, lessons
│   └── adminPresentations.ts    # React Query hooks for sessions, audio, feedback, retry
├── components/
│   ├── AdminShell.tsx           # Shared responsive sidebar, topbar, user badge, breadcrumb
│   ├── AdminToolbar.tsx         # Shared filter toolbar with search, filters, and action slots
│   └── ConfirmDialog.tsx        # Danger confirmation modal (delete, suspend)
├── users/
│   ├── AdminUsersPage.tsx       # Main user directory table
│   ├── UserFormModal.tsx        # Modal to create/edit user & role
│   ├── ResetPasswordModal.tsx   # Modal to generate & copy random password
│   └── UserDetailDrawer.tsx     # Slide-over drawer with learner KPIs & recent sessions
├── curriculum/
│   ├── AdminCurriculumPage.tsx  # Path & Section accordion view with drag-and-drop
│   ├── SectionModal.tsx         # Modal to create/edit section
│   └── LessonEditorModal/       # Dynamic visual lesson authoring modal
│       ├── LessonEditorModal.tsx
│       ├── TheoryForm.tsx       # Markdown editor with live preview & takeaways
│       ├── QuizForm.tsx         # Dynamic question builder (question, choices, correct radio)
│       └── SpeechForm.tsx       # Speech practice prompt, script, duration, and WPM bounds
└── presentations/
    ├── AdminPresentationsPage.tsx # Sessions list with status pills & score tags
    ├── PresentationFilters.tsx  # Search, status dropdown, score slider, date pickers
    └── PresentationDetailModal/ # Comprehensive evaluation modal
        ├── PresentationDetailModal.tsx
        ├── AudioPlayerSection.tsx   # Custom audio player with seekable waveform bar
        ├── TranscriptView.tsx       # Transcript with highlighted filler words
        ├── AiRadarSection.tsx       # Reused PresentationRadarChart component
        └── TeacherNotesForm.tsx     # Instructor feedback editor & "Retry AI" button
```

---

## 6. Defensive Rules, Security & Guardrails

1. **Admin Self-Lock Prevention:**
   The backend validator strictly prevents an authenticated administrator from updating their own status to `suspended` or revoking their own `admin` role.
2. **Audio File Streaming Safeguards:**
   Verify file existence via `Storage::disk('local')->exists()` before streaming. If missing, return a standard 404 JSON response instead of path leakage or 500 fatal errors.
3. **Database Transaction Boundaries:**
   Enclose curriculum reordering and section/lesson cascade deletions within `DB::transaction()`.
4. **Input Sanitization:**
   Sanitize markdown texts, quiz explanations, and teacher notes to prevent Stored XSS attacks.

---

## 7. Testing & Verification Strategy

### 7.1 Backend Pest Tests
- `tests/Feature/Admin/AdminSecurityTest.php`: Assert 401 for unauthenticated and 403 for `student` role on all `/v1/admin/*` routes.
- `tests/Feature/Admin/AdminUserTest.php`: Validate user listing, filtering, creation, role sync, self-lock rejection (422), and password reset.
- `tests/Feature/Admin/AdminCurriculumTest.php`: Test path/section/lesson CRUD, structural validation of `content_json`, and reordering.
- `tests/Feature/Admin/AdminPresentationTest.php`: Verify session listing with filters, audio streaming response, saving teacher notes, and triggering AI retry.

### 7.2 Frontend Vitest Tests
- `AdminUsersPage.test.tsx`: Verify table render, debounced search filtering, modal open, and drawer display.
- `AdminCurriculumPage.test.tsx`: Test accordion rendering, lesson editor form switching (`theory` vs `quiz` vs `speech`), and submit payloads.
- `AdminPresentationsPage.test.tsx`: Test list filters, detail modal rendering with audio controls, radar chart, and feedback saving.
