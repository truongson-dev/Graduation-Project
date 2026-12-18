# ĐẶC TẢ API VÀ KIỂM THỬ CHỨC NĂNG
## TÍNH NĂNG KHÓA HỌC CỦA SINH VIÊN (COURSE & GAMIFICATION)

**Mục tiêu:** Cung cấp cho đội ngũ Tester/QA hợp đồng API, quy tắc nghiệp vụ, trạng thái giao diện UI/UX, các lưu ý/lỗi hiện hữu từ mã nguồn và bộ ca kiểm thử dương/âm có thể kiểm chứng trực tiếp trên nhánh `dev` cho phân hệ **Khóa học của sinh viên**.

| Thông tin | Giá trị |
| :--- | :--- |
| **Sản phẩm** | SoftSkill AI – Graduation Project |
| **Phân hệ bàn giao** | Khóa học & Trò chơi hóa (Courses, Learning, Lesson Exercise, Gamification) |
| **Nguồn đối chiếu** | Mã nguồn nhánh `dev` (`backend/app/Http/Controllers/Api/V1/Learning/*`, `backend/app/Services/Learning/*`, `backend/app/Http/Controllers/Api/V1/Admin/AdminCurriculumController.php`, `frontend/src/features/learning/*`, `frontend/src/features/landing/pages/Course*.tsx`, `frontend/src/features/landing/pages/CoursesPage.tsx`) |
| **API gốc** | `http://localhost:8000/api/v1` |
| **Frontend URLs** | `/courses`, `/courses/:slug`, `/courses/:slug/learn`, `/courses/:slug/learn/lesson`, `/home`, `/achievements` |
| **Xác thực trình duyệt** | Laravel Sanctum Stateful Session Cookie + CSRF (`withCredentials: true`, `X-XSRF-TOKEN`) |
| **Xác thực token** | `Authorization: Bearer {token}` (Access Token mặc định 15 phút; Refresh Token 30 ngày) |
| **Ngày lập** | 06/12/2026 (cập nhật hợp đồng `course` + bài tập sau bài học, quy tắc chỉ mở bài tập sau khi hoàn thành bài học: 18/12/2026) |

---

## 1. Phạm vi bàn giao và quy ước chung

### 1.1. Phạm vi chức năng thuộc bản bàn giao
Tài liệu này bao phủ toàn bộ hành trình học tập của **Sinh viên (`student`)** trên khóa học:
1. Xem danh mục khóa học công khai (`/courses`) và chi tiết khóa học (`/courses/:slug`).
2. Xem bản đồ khóa học gồm các chặng (`sections`) và bài học (`lessons`) theo tiến độ cá nhân (`/courses/:slug/learn`, `/courses/:slug/learn/lesson?lesson={id}`).
3. Thực hiện các dạng bài học: **Lý thuyết (`theory`)**, **Trắc nghiệm (`quiz`)**, **Tự luận chấm AI (`writing`)**, **Video bài giảng (`video`)**, **Audio (`postcard`)** và **Tài liệu (`document`)**.
4. Làm **bài tập ôn tập sau bài học** (`content_json.review_game` + `exercise_enabled`) **chỉ sau khi bài học đã ở trạng thái `passed`**, chấm điểm phía server và trừ tim theo từng câu sai.
5. Theo dõi hệ thống **Gamification**: Điểm kinh nghiệm (`XP`), hệ số nhân (`xp_multiplier`), thưởng combo/milestone, tim (`lives_count` tối đa 5, hồi sau 24h), chuỗi ngày học (`streak`) và bảng xếp hạng (`/achievements`).

> **Quản trị khóa học (admin):** Các API quản trị dùng `/api/v1/admin/courses`, `/api/v1/admin/courses/{course}`, `/api/v1/admin/courses/{course}/sections` (cùng các API sections/lessons/admin khác, yêu cầu `role:admin`). Tài liệu này tập trung vào hợp đồng phía sinh viên; tên thực thể và field trong toàn hệ thống đã dùng thống nhất `course` / `course_id`.

### 1.2. Quy ước API và kiểm thử chung

| Hạng mục | Quy ước hiện tại trong mã nguồn |
| :--- | :--- |
| **Envelope JSON** | Mọi endpoint `/api/v1/courses`, `/api/v1/learning/*` đều trả về bọc trong `{"data": ...}` (riêng `GET .../lessons/{id}/attempts` trả paginator Laravel ở root). |
| **Chưa đăng nhập** | Toàn bộ endpoint `/api/v1/learning/*` yêu cầu `auth:sanctum`; thiếu session/token trả HTTP `401` (`{"message":"Unauthenticated."}`). Riêng `GET /api/v1/courses` là **Public**. |
| **Không tìm thấy bản ghi** | Truy vấn `findOrFail` / `firstOrFail` khi `slug` không tồn tại, khóa học chưa `published` hoặc `is_active = false`, hoặc `section_id`/`lesson_id`/`question_index` không tồn tại sẽ trả HTTP `404`. |
| **Validation lỗi đầu vào** | HTTP `422` kèm cấu trúc `{"message": "...", "errors": {"field": ["..."]}}`. |
| **Bài học đang bị khóa** | HTTP `403` khi gọi `show`, `check-answer`, `attempt` hoặc `exercise/*` vào bài chưa mở khóa. |
| **Bài học chưa hoàn thành** | HTTP `403` khi gọi `exercise/start`, `exercise/answer`, `exercise/finish` cho bài học chưa có `user_lesson_progress.status = 'passed'` (kể cả `unlocked`, `in_progress`, `failed`) với thông điệp `"Bạn cần hoàn thành bài học trước khi làm bài tập."`. |
| **Thiếu cấu hình AI** | HTTP `503` khi nộp bài `writing` nhưng server chưa cấu hình provider AI hợp lệ (`GEMINI_API_KEY` với Gemini hoặc URL với Ollama). |
| **Rate limit** | `POST /api/v1/learning/lessons/{id}/attempt` dùng middleware `throttle:ai-feedback`; vượt giới hạn trả HTTP `429`. |

---

## 2. Dữ liệu khởi tạo và quy tắc nghiệp vụ cốt lõi

### 2.1. Dữ liệu khóa học sau khi chạy `migrate` và `db:seed`
Tester cần nắm rõ 2 nguồn dữ liệu khóa học đang tồn tại trong hệ thống:
1. **Khóa học đang hiển thị công khai trên `/courses`:**
   - **`tu-duy-phan-bien` (*Tư duy phản biện*):** Tạo bởi migration `2026_12_05_000001_import_critical_thinking_videos.php` (lưu ý: migration này bỏ qua khi `APP_ENV=testing`). Gồm **5 chặng (sections)** và **20 bài học dạng `video`** (`pass_threshold = 0`, `xp_reward = 15`), trỏ tới tệp tĩnh trong public storage `/videos/critical-thinking/<tên-file>.mp4` (API tự resolve URL từ `/storage/...` hoặc `/videos/...`).
2. **Các khóa học bị ẩn khỏi danh sách công khai bởi `courseVisibility.ts`:**
   - `frontend/src/features/learning/courseVisibility.ts` định nghĩa `RETIRED_MOCK_COURSE_SLUGS` ẩn 4 slug khỏi `/courses`: `ky-nang-mem`, `nghe-thuat-dat-cau-hoi`, `thuyet-trinh-cuon-hut`, `phong-van-chuyen-nghiep`.
   - Tuy nhiên, sau khi chạy `php artisan db:seed`, `CourseSeeder` vẫn tạo đầy đủ khóa học **`ky-nang-mem`** (*Kỹ năng mềm*) trong CSDL gồm **7 chặng (sections)** và **24 bài học** thuộc 3 loại `theory`, `quiz` (có `combo_enabled: true`), `writing` (có `milestone_bonus_enabled: true` ở bài cuối mỗi chặng).
   - **Cách test đầy đủ `theory` / `quiz` / `writing` trên UI:** Sau khi đăng nhập, Tester truy cập trực tiếp URL **`/courses/ky-nang-mem/learn`** (vì API `GET /api/v1/learning/courses/ky-nang-mem` vẫn hoạt động bình thường với khóa học `published` + `is_active = true`), hoặc kiểm tra trực tiếp qua API/Postman.

### 2.2. Quy tắc mở khóa tuyến tính (Linear Unlock)
- Khi lần đầu gọi `GET /api/v1/learning/courses`, `GET /api/v1/learning/courses/{slug}` hoặc `GET /api/v1/learning/progress`, `ProgressService::initializeForUser()` tự động:
  - Tạo bản ghi `user_gamification` (`total_xp = 0`, `lives_count = 5`, `tournament_tier = 'Đồng'`).
  - Mở khóa (`status = 'unlocked'`) **bài học đầu tiên (`sort_order` nhỏ nhất, tie-break `id`) của chặng đầu tiên (`sort_order` nhỏ nhất)**.
- Các bài học còn lại mặc định trả trạng thái `'locked'`.
- Trạng thái của từng chặng (`section.status`):
  - `'complete'`: Tất cả bài học trong chặng đều có trạng thái `'passed'`.
  - `'current'`: Chặng đầu tiên tính theo `sort_order` chưa hoàn thành hết.
  - `'locked'`: Các chặng nằm sau chặng `'current'`.
- Khi sinh viên vượt qua (`passed = true`) một bài học: `ProgressService::unlockNext()` tự động mở khóa bài có `sort_order` kế tiếp trong cùng chặng (bỏ qua chặng rỗng); nếu đã là bài cuối chặng thì mở khóa bài đầu tiên của chặng tiếp theo.

### 2.3. Quy tắc tính điểm, XP, Tim (Lives), Streak và Giải đấu
- **Ngưỡng đạt (`pass_threshold`):**
  - `theory`, `video`, `postcard`, `document`: Tự động đạt `score = 100`, `passed = true`.
  - `quiz`: `score = round((correctCount / totalQuestions) * 100)`, đạt khi `score >= pass_threshold` (mặc định `70`). Đáp án không hợp lệ (rỗng, `false`, chuỗi chữ) không được ép về `0`.
  - `writing`: Chấm bởi AI Agent `AnswerGrader` (thang `0–100`), đạt khi `score >= pass_threshold` (mặc định `70`). `PreflightGuard` có thể chặn prompt injection/nội dung rác (`422`) trước khi gọi AI; lỗi AI trả `429`/`502`.
  - **Bài tập sau bài học:** `exercisePassThreshold()` lấy `content_json.exercise_pass_threshold` (kẹp `0–100`); nếu không có thì dùng `pass_threshold` của bài (nếu `> 0`, tối đa `100`), mặc định `70`. `score = round((correctCount / totalQuestions) * 100)`, `passed = score >= ngưỡng`.
- **Thưởng XP (chỉ cộng một lần khi bài học được hoàn thành lần đầu qua `/attempt` — `!$alreadyPassed`):**
  - `baseXp = max(10, lesson.xp_reward)` (thực tế `LessonAttemptService` dùng trực tiếp `lesson.xp_reward`; `LessonExerciseService` không còn cộng XP vì chỉ gọi được sau khi bài học đã `passed`).
  - `milestoneBonus = +10 XP` nếu bài là bài cuối chặng (`sort_order >= sectionLessonCount`) và `content_json.milestone_bonus_enabled === true`.
  - `xpBonus` (Quiz Combo): Nếu `type === 'quiz'` và `content_json.combo_enabled === true`, tính chuỗi trả lời đúng liên tiếp dài nhất (`longestCombo`): `xpBonus = min(5, max(0, longestCombo - 1))`. Bài tập `review_game` luôn trả `xp_bonus = 0`.
  - Hệ số nhân (`xp_multiplier`): Giá trị trong `[1.00, 3.00]`; tổng XP cộng vào tài khoản là `round((baseXp + xpBonus + milestoneBonus) * xp_multiplier)`. Làm lại bài đã `passed` trả `xp_earned = 0`. Bài tập ôn tập sau bài học luôn trả `xp_earned = 0`, `xp_bonus = 0`, `milestone_bonus = 0`.
- **Tim (`lives_count`):**
  - Tối đa `5` tim. Tim bị trừ **1 cho mỗi câu trả lời sai** khi `check-answer` (Quiz), trực tiếp nộp Quiz (`/attempt`, các câu chưa được kiểm tra trước đó), hoặc mỗi câu sai trong bài tập `review_game`. Gọi `POST /lives/consume` cũng trừ 1 tim và trả `422` nếu đã hết tim.
  - Khi `lives_count` về `0`, server đặt `lives_refill_at = now + 24 giờ`. Khi qua mốc `lives_refill_at`, gọi lại API gamification/attempt sẽ tự hồi đủ `5` tim (lazy refill).
  - Nộp bài `writing` không đạt không trực tiếp trừ tim trong `LessonAttemptService`; tuy nhiên mọi endpoint nộp/kiểm tra bài đều chặn `422 errors.lives` khi `lives_count = 0` (trừ trường hợp Quiz đã trả lời đủ tất cả câu hỏi).
- **Chuỗi ngày học (`streak`) & Giải đấu tuần (`leaderboard`):**
  - Mỗi lần vượt qua bài học lần đầu qua `/attempt`, `lessons_completed` của ngày hôm nay tăng 1; `current_streak` đếm số ngày liên tiếp có `lessons_completed > 0` tính ngược từ hôm nay (hoặc hôm qua nếu hôm nay chưa học), theo múi giờ `app.learning_timezone` (mặc định `Asia/Ho_Chi_Minh`).
  - Bảng xếp hạng lấy **Top 20** theo kỳ (`week` mặc định: lọc theo hạng `tournament_tier` của người dùng; `month`: toàn hệ thống theo tháng; `all`: toàn hệ thống theo `total_xp`), theo 10 bậc: `Đồng → Bạc → Vàng → Lam Ngọc → Hồng Ngọc → Ngọc Lục Bảo → Thạch Anh Tím → Ngọc Trai → Hắc Diệu Thạch → Kim Cương`.

### 2.4. Dữ liệu bài tập sau bài học (`content_json.review_game`)
- **Điều kiện mở bài tập:** Chỉ được gọi `exercise/start`, `exercise/answer`, `exercise/finish` khi `user_lesson_progress` của bài học đã `passed` (đã hoàn thành bài học). Hoàn thành bài tập ôn tập **không** thay đổi trạng thái bài học, **không** cộng XP và **không** ghi nhận thêm streak; kết quả bài tập chỉ cập nhật `best_score` của bài học đã `passed`.
- Bài tập nằm trong `content_json.review_game` (mảng câu hỏi) và bật/tắt bởi `content_json.exercise_enabled` (nếu thiếu khóa này thì mặc định bật khi `review_game` có câu hỏi). Ngưỡng đạt dùng `content_json.exercise_pass_threshold`.
- Các loại câu hỏi được hỗ trợ: `choice` (`options`, `correct` là chỉ số), `true_false` (`correct` boolean), `fill_blank` (`answer`, tùy chọn `accepted_answers`), `arrange` (`items`, `correct_order`), `match` (`pairs: [{left,right}]`, đáp án là mảng right theo thứ tự left). Loại không xác định được chuẩn hóa về `choice`.
- **Bảo mật:** API chi tiết bài học và `exercise/start` chỉ trả câu hỏi đã làm sạch (`type`, `question`, `options`/`items`/`left_items`+`right_items`), **không** trả `correct`, `explanation`, `answer` hay `pairs` gốc; với `match`, mảng `right_items` được xoay vòng.
- **Video quiz:** Bài học video dùng `content_json.review_game` + `exercise_enabled` cho bài tập ôn tập sau khi xem video **và đã hoàn thành bài học**; không còn cơ chế checkpoint giữa video hay các field/endpoint liên quan. Migration ngày `2026_12_17_085910` chuyển dữ liệu cũ sang `review_game` cho các bài `video`.

---

## 3. Đặc tả hợp đồng API chi tiết

### 3.1. Danh mục khóa học công khai

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Endpoint** | `GET /api/v1/courses` |
| **Xác thực** | Không yêu cầu (Public) |
| **Thành công (`200 OK`)** | `{ "data": [{ id, title, slug, description, subtitle, cover_image_url, audience, level, duration, objectives, sections: [{id, title, subtitle, lessons_count}], sections_count, lessons_count, is_active }] }` |
| **Ghi chú** | Chỉ trả các `Course` thỏa `is_active = true` và `status = 'published'` (scope `published()`), sắp theo `sort_order`, `id`. |

### 3.2. Khóa học, Chặng học và Chi tiết Bài học (`auth:sanctum`)

| Method & URI | Mô tả & Payload `200 OK` | Lỗi cần kiểm tra |
| :--- | :--- | :--- |
| `GET /api/v1/learning/courses` | Danh sách khóa học đang xuất bản kèm tiến độ: `[{ id, title, slug, description, sections_count, user_progress: { completed_sections, total_sections, percentage } }]`. | `401` nếu chưa đăng nhập. |
| `GET /api/v1/learning/courses/{slug}` | Chi tiết khóa học + khởi tạo mở khóa bài 1 nếu user mới. Trả `{ data: { id, title, slug, description, sections: [{ id, title, subtitle, icon, sort_order, lessons_count, status, progress: { completed, total }, lessons: [{ id, title, type, sort_order, pass_threshold, xp_reward, status, best_score, completed_at, review_game_count, exercise_enabled }] }], summary: { completed_sections, total_sections, completed_lessons, total_lessons, percentage, next_lesson } } }`. `next_lesson` có dạng `{ id, title, section }` hoặc `null`. | `401` chưa đăng nhập; `404` nếu `slug` không tồn tại hoặc khóa học chưa `published`/`is_active=true`. |
| `GET /api/v1/learning/sections/{id}` | Chi tiết chặng và danh sách bài học: `{ data: { id, course_id, title, subtitle, icon, sort_order, lessons: [{ id, title, type, sort_order, pass_threshold, xp_reward, status, best_score, completed_at }] } }`. | `401` chưa đăng nhập; `404` nếu `id` không tồn tại/không phải số hoặc khóa học chưa xuất bản. |
| `GET /api/v1/learning/lessons/{id}` | Chi tiết bài học để hiển thị: `{ data: { id, title, type, pass_threshold, xp_reward, section: { id, title }, status, best_score, content } }`. **Bảo mật:** `content.questions` (quiz) bị lọc chỉ giữ `text` và `options`; `content.review_game` bị lọc bỏ đáp án/giải thích; `content.sample_answer` bị xóa đến khi bài `passed`. Luôn bổ sung `content.exercise_enabled`, `content.exercisable`, `content.exercise_pass_threshold`, `content.review_game`. | `401` chưa đăng nhập; `403` nếu bài bị khóa; `404` nếu `id` không tồn tại hoặc khóa học chưa xuất bản. |
| `GET /api/v1/learning/progress` | Tóm tắt tiến độ tổng thể (ưu tiên slug `'ky-nang-mem'`, nếu không có thì lấy khóa học xuất bản đầu tiên). Trả `{ data: { course_title, course_slug, completed_sections, total_sections, completed_lessons, total_lessons, percentage, next_lesson } }`. Nếu không có khóa học nào trả các bộ đếm bằng `0` và `next_lesson: null` (không có `course_title`/`course_slug`). | `401` chưa đăng nhập. |
| `GET /api/v1/learning/dashboard` | Dashboard sinh viên tổng hợp (`overview`, `activity_series`, `this_week`, `courses_progress`, `presentation_analytics`, `daily_goals`, `achievements`). | `401` chưa đăng nhập. |

### 3.3. Kiểm tra từng câu trắc nghiệm (`check-answer`)

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Request** | `POST /api/v1/learning/lessons/{id}/check-answer` (`auth:sanctum`) |
| **Body JSON** | `{ "question_index": 0, "answer": 1, "session_id": "uuid-tu-client" }` (`question_index`: required integer min 0; `answer`: required integer min 0; `session_id`: nullable string max 64, mặc định `"default"`). |
| **Thành công (`200 OK`)** | `{ "data": { "correct": true, "correct_answer": 1, "selected_answer": 1, "explanation": "...", "lives_count": 5, "lives_max": 5, "lives_refill_at": null, "is_out_of_lives": false } }` |
| **Quy tắc tim & idempotency** | Trả lời sai trừ ngay 1 tim (`lives_count - 1`; đặt `lives_refill_at = now + 24h` khi về 0). Kiểm tra lại cùng `session_id` + `question_index` trả lại kết quả đã lưu và **không** trừ thêm tim. Khi `lives_count = 0`, `check-answer` trả `422 errors.lives`. |
| **Lỗi nghiệp vụ** | - `422`: `"Bài học này không phải trắc nghiệm."` (nếu `type !== 'quiz'`), lỗi validate, hoặc hết tim (`errors.lives`).<br>- `403`: `"Bài học này đang bị khóa."` (nếu chưa có progress hoặc `status === 'locked'`).<br>- `404`: `"Không tìm thấy câu hỏi."` (nếu `question_index` vượt số câu hỏi), không có lesson, hoặc khóa học chưa xuất bản. |

### 3.4. Nộp bài học & Lịch sử làm bài (`attempt`)

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Request** | `POST /api/v1/learning/lessons/{id}/attempt` (`auth:sanctum`, middleware `throttle:ai-feedback`) |
| **Body theo loại bài** | - **Theory / Video / Postcard / Document:** `{ "completed": true }` (`completed`: nullable boolean)<br>- **Quiz:** `{ "answers": [0, 2, 1], "session_id": "uuid-tu-client" }` (`answers`: required array; `answers.*`: nullable integer ≥ 0; `session_id`: nullable string max 64)<br>- **Writing:** `{ "content": "Đoạn văn tối thiểu 20 ký tự..." }` (`content`: required string, `min:20`, `max:10000`) |
| **Validation `422` chính xác** | - Thiếu `answers`: `"Vui lòng chọn câu trả lời cho các câu hỏi."`<br>- Thiếu `content`: `"Nội dung bài viết không được để trống."`<br>- `content` < 20 ký tự: `"Bài viết quá ngắn. Vui lòng viết ít nhất 20 ký tự."`<br>- `content` > 10.000 ký tự: `"Bài viết không được vượt quá 10,000 ký tự."` |
| **Quy tắc Quiz & tim** | Với Quiz, các câu đã kiểm tra bằng `check-answer` cùng `session_id` không bị trừ tim lại khi nộp; các câu chưa kiểm tra mà sai sẽ bị trừ tim khi nộp (nếu còn tim). Nếu người dùng đã trả lời đủ tất cả câu hỏi, vẫn được nộp Quiz khi `lives_count = 0`. |
| **Lỗi nghiệp vụ** | - `422` khi hết tim (`lives_count <= 0`): `errors.lives = ["Bạn đã hết tim. Vui lòng đợi thời gian hồi phục hoặc quay lại sau."]`<br>- `403` khi bài học bị khóa: `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."`<br>- `503` khi bài `writing` nhưng chưa có AI provider hợp lệ: `"Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên."`<br>- `422` khi `PreflightGuard` từ chối nội dung writing; `429` khi AI rate-limit; `502` khi AI lỗi/phản hồi không hợp lệ; `429` khi vượt rate limit `ai-feedback`. |
| **Thành công (`200 OK`)** | `{ "data": { "attempt_id": 12, "score": 85, "passed": true, "xp_earned": 25, "xp_bonus": 0, "milestone_bonus": 0, "results": [...] \| null, "ai_feedback": { "summary": "...", "strengths": [...], "improvements": [...] } \| null, "next_lesson": { "id": 5, "title": "..." } \| null, "lives_count": 5, "lives_max": 5, "lives_refill_at": null } }` |
| **Lịch sử làm bài** | `GET /api/v1/learning/lessons/{id}/attempts?page=1&per_page=20` → paginator Laravel ở root (`data`, `current_page`, `last_page`, `per_page`, `total`, ...), sắp xếp `attempt_number` giảm dần; `per_page` mặc định `20`, kẹp trong `[1, 100]`. |

### 3.5. Bài tập ôn tập sau bài học (`exercise`, `auth:sanctum`)

Điều kiện để gọi được cả 3 endpoint: khóa học của bài học phải `published` + `is_active = true`; bài học phải bật bài tập (`exercise_enabled = true` và `review_game` có ít nhất 1 câu hỏi); người dùng phải có `user_lesson_progress` của bài học ở trạng thái `'passed'` (đã hoàn thành bài học). Trạng thái `'unlocked'`/`'in_progress'`/`'failed'` bị từ chối `403` với thông điệp `"Bạn cần hoàn thành bài học trước khi làm bài tập."`; bài bị khóa hoặc chưa có progress trả `403` `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."`.

#### 3.5.1. Bắt đầu lượt làm bài tập

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Endpoint** | `POST /api/v1/learning/lessons/{id}/exercise/start` |
| **Body** | Không yêu cầu body. |
| **Thành công (`200 OK`)** | `{ "data": { "attempt_id": 31, "total_questions": 2, "questions": [{ "type": "choice", "question": "2 + 2 bằng mấy?", "options": ["3", "4"] }, { "type": "true_false", "question": "Bầu trời màu xanh." }], "lives_count": 5, "lives_max": 5, "lives_refill_at": null } }` |
| **Quy tắc** | Tạo `lesson_exercise_attempt` mới ở trạng thái `in_progress` (`status`), `total_questions` bằng số câu hỏi; câu hỏi đã làm sạch (không có `correct`/`explanation`). Không trừ tim khi bắt đầu. |
| **Lỗi** | - `404`: khóa học chưa xuất bản/không tồn tại; hoặc `"Bài học này không có bài tập."` khi bài không bật/không có câu hỏi.<br>- `403`: `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."` (bài bị khóa/chưa có progress) hoặc `"Bạn cần hoàn thành bài học trước khi làm bài tập."` (bài chưa `passed`).<br>- `422 errors.lives`: `"Bạn đã hết tim. Vui lòng đợi thời gian hồi phục hoặc quay lại sau."` |

#### 3.5.2. Trả lời và chấm ngay từng câu

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Endpoint** | `POST /api/v1/learning/lessons/{id}/exercise/answer` |
| **Body JSON** | `{ "attempt_id": 31, "question_index": 0, "answer": 1 }`<br>- `attempt_id`: required integer min 1, phải thuộc đúng user + lesson.<br>- `question_index`: required integer min 0, phải tồn tại trong `review_game`.<br>- `answer`: bắt buộc có mặt (`present`); kiểu tùy loại câu: `choice` = chỉ số integer, `true_false` = boolean, `fill_blank` = string/số, `arrange`/`match` = mảng chuỗi. |
| **Thành công (`200 OK`)** | `{ "data": { "question_index": 0, "correct": false, "correct_answer": 1, "explanation": "2 + 2 = 4.", "selected_answer": 0, "attempt_id": 31, "answered_count": 1, "correct_count": 0, "total_questions": 2, "attempt_status": "in_progress", "is_out_of_lives": false, "lives_count": 4, "lives_max": 5, "lives_refill_at": null } }` |
| **Quy tắc chấm & tim** | Chấm hoàn toàn phía server. **Mỗi câu sai trừ ngay 1 tim**; câu đúng không trừ tim. Đã trả lời một câu trong cùng `attempt_id` (gọi lại cùng `question_index`) sẽ trả lại kết quả đã lưu, **không** trừ thêm tim. Khi tim về `0` ở câu chưa cuối cùng, `attempt_status` chuyển `out_of_lives` và `is_out_of_lives = true`; nếu câu cuối cùng dùng hết tim cuối, attempt vẫn `in_progress` (`is_out_of_lives = false`) để vẫn có thể `finish`. |
| **Lỗi** | - `404`: `"Không tìm thấy câu hỏi."` (index ngoài biên), `"Không tìm thấy lượt làm bài."` (attempt không tồn tại/không thuộc user+lesson), hoặc bài không có bài tập/khóa học chưa xuất bản.<br>- `403`: `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."` (bài bị khóa/chưa có progress) hoặc `"Bạn cần hoàn thành bài học trước khi làm bài tập."` (bài chưa `passed`).<br>- `422 errors.lives`: hết tim (attempt đang `out_of_lives` hoặc `lives_count = 0` khi trả lời câu mới).<br>- `422 errors.attempt`: `"Lượt làm bài đã kết thúc."` (attempt không còn `in_progress`/`completed`). |

#### 3.5.3. Kết thúc và nộp bài tập

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Endpoint** | `POST /api/v1/learning/lessons/{id}/exercise/finish` |
| **Body JSON** | `{ "attempt_id": 31 }` (`attempt_id`: required integer min 1). |
| **Quy tắc** | Điều kiện tiên quyết: bài học đã `passed` (đã hoàn thành bài học). Phải trả lời **tất cả** câu hỏi trước khi nộp. `score = round(correct / total * 100)`, `passed = score >= exercisePassThreshold()`. Tạo `user_lesson_attempt` (với `answers_json` chứa `exercise_attempt_id` và mảng đáp án), cập nhật `user_lesson_progress.best_score = max(best_score, score)`; **không** thay đổi `status` (giữ `'passed'`), không cộng XP (`xp_earned = 0`, `xp_bonus = 0`, `milestone_bonus = 0`) và không ghi nhận thêm streak. Gọi lại `finish` trên cùng attempt đã `completed` là **idempotent**: trả lại kết quả đã lưu với `xp_earned = 0`, `xp_bonus = 0`, `milestone_bonus = 0`, `next_lesson = null` (có thêm `best_score`). |
| **Thành công (`200 OK`)** | `{ "data": { "attempt_id": 42, "exercise_attempt_id": 31, "score": 50, "passed": true, "xp_earned": 0, "xp_bonus": 0, "milestone_bonus": 0, "results": [{ "question_index": 0, "correct": false, "correct_answer": 1, "explanation": "2 + 2 = 4." }, { "question_index": 1, "correct": true, "correct_answer": true, "explanation": "Đúng." }], "ai_feedback": null, "next_lesson": { "id": 5, "title": "..." } \| null, "correct_count": 1, "wrong_count": 1, "total_questions": 2, "attempt_status": "completed", "lives_count": 4, "lives_max": 5, "lives_refill_at": null } }` |
| **Lỗi** | - `404`: `"Không tìm thấy lượt làm bài."` hoặc bài học/khóa học không hợp lệ.<br>- `403`: `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."` (bài bị khóa/chưa có progress) hoặc `"Bạn cần hoàn thành bài học trước khi làm bài tập."` (bài chưa `passed`).<br>- `422 errors.answers`: `"Bạn cần trả lời hết các câu hỏi trước khi nộp bài."`<br>- `422 errors.lives`: attempt đang `out_of_lives`.<br>- `422 errors.attempt`: lượt làm bài đã kết thúc. |

### 3.6. Gamification, Tim, Streak và Bảng xếp hạng (`auth:sanctum`)

| Method & URI | Payload `200 OK` & Quy tắc |
| :--- | :--- |
| `GET /api/v1/learning/gamification` | `{ data: { total_xp, xp_multiplier, current_streak, longest_streak, lives_count, lives_max: 5, lives_refill_at, tournament_tier, tournament_rank, days_remaining, season_ends_at } }`. Tự động kiểm tra và hồi 5 tim nếu đã qua `lives_refill_at`. |
| `POST /api/v1/learning/lives/consume` | Trừ 1 tim (nếu `lives_count > 0`); đặt `lives_refill_at = now + 24h` khi về 0. Trả `{ data: { lives_count, lives_max: 5, lives_refill_at } }`. Hết tim trả `422 errors.lives`. |
| `GET /api/v1/learning/streak` | `{ data: { current_streak, longest_streak, this_week: [{ day, date, completed, xp }], completed_today } }` (`this_week` luôn đủ 7 ngày). |
| `GET /api/v1/learning/leaderboard?period=week\|month\|all` | Mặc định `period=week`. Trả `{ data: { tier, period, week_start, period_start, season_ends_at, days_remaining, total_participants, rankings: [{ rank, user_id, user_name, username, avatar_url, tier, xp, xp_this_week }], user_rank, user_username, user_xp, user_xp_this_week } }`. `week` lọc theo cùng `tournament_tier`; `month`/`all` xếp hạng toàn hệ thống, tối đa 20 người. |

---

## 4. Nội dung hiển thị trên màn hình (UI Expectations)

Tester phải đối chiếu đồng thời HTTP Response trong tab Network và nội dung hiển thị thực tế trên màn hình:

| Màn hình / Thành phần | Trạng thái / Tình huống | Nội dung hiển thị chuẩn theo mã nguồn Frontend |
| :--- | :--- | :--- |
| **`/courses`** (`StudentCoursesPage`) | Không có khóa học nào được phép hiển thị | `"Chưa có khóa học được xuất bản"`; khi lọc/tìm không khớp: `"Không tìm thấy khóa học phù hợp"`; khi lỗi tải: `"Không thể tải danh sách khóa học"` + nút `"Thử lại"`. |
| **`/courses/:slug`** (`CourseDetailPage`) | Không tìm thấy slug / Đã có tiến độ | Không thấy: `"Không tìm thấy khóa học"` và nút `"Quay lại danh sách khóa học"`. Nút hành động chính: `"Bắt đầu học"` (chưa học) hoặc `"Tiếp tục học"` (đã có bài hoàn thành, trỏ tới bài `next_lesson`). |
| **`/courses/:slug/learn`** & **`/courses/:slug/learn/lesson`** (`CourseLessonPage`) | Khung học khóa học | Header hiển thị `"Đang học"`, `"Tiến độ khóa học"`, `"{completed}/{total} bài"`, `"{percentage}%"`; `CourseLearningSidebar` hiển thị danh sách chặng/bài, bài bị khóa bị `disabled`; `GamificationMetricsBar` (desktop) hiển thị XP/streak/tim. Khi khóa học rỗng: `"Khóa học chưa có bài học nào"` và nút `"Quay lại các khóa học"`. |
| **`CourseLessonPage`** | Đang tải / Lỗi mở bài | Đang tải khóa học: `"Đang tải khóa học..."`; đang tải bài: `"Đang tải nội dung bài học..."`; lỗi / bài bị khóa: `"Bài học chưa được mở khóa hoặc không tồn tại."` + nút `"Về trang khóa học"`. |
| **`VideoContent`** | Video có bài tập / không có bài tập / lỗi video | Video cục bộ phát hết: nếu bài **chưa `passed`**, gọi hoàn thành bài học (`POST /attempt` `{completed: true}`) kể cả khi bài có bài tập; nếu bài đã `passed` và có bài tập, mở chế độ ôn tập (`?mode=exercise`). Nút `"Hoàn thành bài học"` ở thanh điều hướng dưới luôn hiển thị cho bài `video` chưa `passed` (kể cả có bài tập). Nút `"Làm bài tập"`/`"Ôn tập lại"` dưới bài và mục `"Bài tập"` ở sidebar bị vô hiệu hóa (kèm biểu tượng khóa, tooltip `"Hoàn thành bài học trước khi làm bài tập"`) khi bài chưa `passed`; dòng mô tả hiển thị `"Hoàn thành bài học trước để mở khóa bài tập ôn tập."`; truy cập trực tiếp `?mode=exercise` khi chưa `passed` vẫn hiển thị nội dung bài học, không mở `LessonExercise`. Khi thiếu/hỏng file video: `"Không thể phát video bài giảng"` và `"Video chưa được cấu hình hoặc không tồn tại."` |
| **`TheoryContent`** | Đọc lý thuyết | Nút `"Đã hiểu & Hoàn thành"`, khi đang gửi hiển thị `"Đang lưu tiến trình..."`. |
| **`QuizContent`** | Làm trắc nghiệm | Header `"Câu hỏi X / Y"`, badge tim `"{lives}/{livesMax}"`; nút `"Kiểm tra đáp án"` → banner `"Chính xác!"` hoặc `"Chưa đúng"` + `"Đáp án đúng: A/B/C/D"` + giải thích + `"Đã trừ 1 tim · Còn {lives}/{livesMax} tim"` khi sai; nút `"Câu trước"`, `"Câu tiếp theo"`, `"Nộp bài trắc nghiệm"`. Khi hết tim giữa bài: panel `"Bạn đã hết tim"` + đồng hồ hồi tim; nếu đã trả lời đủ tất cả câu vẫn hiện thông báo được phép nộp bài. |
| **`WritingContent`** | Làm tự luận AI | Nút ẩn/hiện `"Xem tiêu chí chấm điểm"` / `"Ẩn tiêu chí chấm điểm"`; bộ đếm `"{wordCount} từ · {charCount} / 20 ký tự tối thiểu"`; dưới 20 ký tự hiện `"Cần thêm {20 - charCount} ký tự nữa"` và khóa nút `"Nộp bài & Chấm AI"`; khi đang chấm hiện `"AI đang chấm bài và phân tích nhận xét... (có thể mất 10-20 giây)"`. |
| **`LessonExercise`** | Làm bài tập sau bài học (chỉ mở sau khi bài học `passed`) | Đang tải: `"Đang chuẩn bị bài tập..."`; tiêu đề `"Bài tập ôn tập"`, `"Câu X/Y · {tên bài}"`, badge tim; trả lời đúng: `"Chính xác!"`; sai: `"Chưa chính xác — đáp án đúng: ..."` + `"Đã trừ 1 tim · Còn {lives}/{livesMax} tim"`; nút `"Câu tiếp theo →"` / `"Xem kết quả"`. Kết thúc đạt: `"Hoàn thành bài tập!"` + `"Bạn trả lời đúng {correct}/{total} câu hỏi · Điểm số {score}/100"` + `"Nhận được +{xp} XP"` (bài tập sau bài học trả `xp_earned = 0` nên dòng này không hiển thị); không đạt: `"Chưa đạt điểm yêu cầu"` + `"Hãy xem lại nội dung bài học và thử lại để đạt điểm yêu cầu."`; nút `"Làm lại"`, `"Học tiếp"` (`isAlreadyPassed = true`), `"Quay lại bài học"`. Hết tim: panel `"Bạn đã hết tim"` + `"Tim hồi phục sau ..."` / `"Tim đã sẵn sàng hồi phục"`, nút `"Làm lại bài tập"` chỉ bật khi đồng hồ về `00:00:00` hoặc đã qua `lives_refill_at`. |
| **`CourseLessonPage` Modal** | Sau khi nộp `/attempt` thành công (modal hiện cho mọi kết quả `/attempt` — xem Bug #1) | Tiêu đề `"Chúc mừng bạn!"`, thông báo `+{xp_earned} XP`, dòng thưởng combo/milestone (nếu > 0), `"Bài tiếp theo: {title}"`, nút `"Ở lại bài học"` và `"Học tiếp bài mới"` / `"Về trang khóa học"`. Bài tập ôn tập sau bài học luôn trả `xp_earned = 0` nên không mở modal này. *(Xem Cảnh báo Bug #1 ở Mục 5)* |

---

## 5. Cảnh báo kỹ thuật & Lỗi hiện hữu (Known Issues / Gaps)

Trong quá trình rà soát mã nguồn nhánh `dev`, phát hiện các vấn đề thực tế ảnh hưởng trực tiếp đến quá trình kiểm thử UI/E2E. Tester cần nắm rõ để ghi nhận đúng bằng chứng lỗi (Bug Report) thay vì nhầm là lỗi môi trường:

1. **[CRITICAL – Bug #1] `CourseLessonPage` hiện modal `"Chúc mừng bạn!"` kể cả khi bài Quiz/Writing không đạt (`passed = false`) và bỏ sót nhận xét AI:**
   - Trong `CourseLessonPage.tsx`, `handleQuizSubmit` / `submitAttempt` gọi `setCompletion(result)` ngay khi request `/attempt` thành công mà không kiểm tra `result.passed`.
   - Hệ quả: Khi nộp Quiz/Writing không đạt (`passed: false`, `xp_earned: 0`), giao diện vẫn chúc mừng hoàn thành `+0 XP` và không hiển thị `score`, `ai_feedback` (`summary`, `strengths`, `improvements`) hay nút thử lại; component `LessonResultModal.tsx` đã có sẵn phần này nhưng chưa được gắn vào `CourseLessonPage`. Lưu ý: kết quả **bài tập sau bài học** (`LessonExercise`) đã hiển thị đúng trạng thái đạt/không đạt riêng.
2. **[MAJOR – Bug #2] `CourseLessonPage` chưa hiển thị lỗi khi nộp bài `/attempt` thất bại:**
   - `attemptMutation.mutate` trong `CourseLessonPage.tsx` chỉ có `onSuccess`, không có `onError`. Nếu sinh viên hết tim (`422`), thiếu cấu hình AI (`503`), dữ liệu writing bị `PreflightGuard` từ chối (`422`) hoặc AI lỗi (`429`/`502`), màn hình không hiện thông báo lỗi rõ ràng. `QuizContent` (lỗi `check-answer`), `LessonExercise` và `WritingContent` đã có xử lý lỗi cục bộ; trang học có `GamificationMetricsBar` hiển thị tim/XP/streak trên desktop.
3. **[MEDIUM – Bug #3] Thiếu tự khởi tạo tiến độ khi gọi trực tiếp `/sections/{id}`, `/lessons/{id}` hoặc `/exercise/*`:**
   - `ProgressService::initializeForUser()` chỉ được gọi gián tiếp qua `getCourseProgress()` của `/learning/courses`, `/learning/courses/{slug}` và `/learning/progress`. Nếu tài khoản mới gọi thẳng `GET /api/v1/learning/sections/{id}`, `GET /api/v1/learning/lessons/{id}` hoặc `POST /api/v1/learning/lessons/{id}/exercise/start` trước khi gọi API khóa học, bài đầu tiên vẫn ở trạng thái `locked` và trả `403`.
4. **[INFO – Visibility] Khóa học seed `ky-nang-mem` bị ẩn trên UI công khai:**
   - `GET /api/v1/courses` trả `ky-nang-mem` (vì đã `published` + `is_active`), nhưng `courseVisibility.ts` loại 4 slug `RETIRED_MOCK_COURSE_SLUGS` khỏi danh sách `/courses`. API chi tiết `/learning/courses/ky-nang-mem` và URL trực tiếp `/courses/ky-nang-mem/learn` vẫn hoạt động bình thường. Backend dashboard cũng ẩn các slug này nếu có khóa học thật khác.

---

## 6. Ma trận ca kiểm thử bàn giao (Test Case Matrix)

| ID | Mức | Nhóm | Tình huống / Thao tác | Đầu vào / Điều kiện | Kết quả mong đợi (API & UI) | Ghi chú QA |
| :--- | :-: | :--- | :--- | :--- | :--- | :--- |
| **CRS-01** | P1 | Public | Xem danh mục khóa học công khai | Không cần đăng nhập; truy cập `/courses` & gọi `GET /api/v1/courses` | API `200` trả các khóa học `is_active=true` và `status=published`, không có khóa `draft`. UI hiển thị khóa `tu-duy-phan-bien`, ẩn 4 slug trong `RETIRED_MOCK_COURSE_SLUGS`. | Kiểm tra cả khi chưa login. |
| **CRS-02** | P1 | Public | Xem chi tiết khóa học hợp lệ | Truy cập `/courses/tu-duy-phan-bien` | Hiển thị tên, mô tả, mục tiêu, đối tượng, danh sách 5 chặng; nút `"Bắt đầu học"` (hoặc `"Tiếp tục học"` nếu đã có tiến độ) trỏ tới `/courses/tu-duy-phan-bien/learn` hoặc bài `next_lesson`. | Kiểm tra responsive desktop & mobile. |
| **CRS-03** | P2 | Public | Xem chi tiết khóa học không tồn tại | Truy cập `/courses/khong-ton-tai` | UI hiển thị `"Không tìm thấy khóa học"` và nút `"Quay lại danh sách khóa học"`. | |
| **SEC-01** | P0 | Auth | Truy cập API learning khi chưa đăng nhập | Guest (không cookie/token) gọi các endpoint `/api/v1/learning/*` (courses, sections, lessons, attempt, check-answer, exercise, gamification, lives, leaderboard, streak) | Toàn bộ trả HTTP `401 Unauthorized`; UI `/courses/:slug/learn` chuyển hướng về `/auth`. | |
| **CRS-04** | P0 | Khóa học | Người dùng mới mở khóa học lần đầu | Tài khoản mới chưa từng học gọi `GET /api/v1/learning/courses/ky-nang-mem` | API `200`; `sections[0].status = "current"`, `sections[1..6].status = "locked"`; tự tạo `user_gamification` (`lives_count = 5`, `total_xp = 0`, `tier = "Đồng"`). | Bài 1 của chặng 1 phải ở trạng thái `unlocked`. |
| **CRS-05** | P1 | Khóa học | Lấy chi tiết khóa học slug sai / draft / inactive | `GET /api/v1/learning/courses/slug-khong-ton-tai` (và khóa `status=draft` hoặc `is_active=false`) | HTTP `404 Not Found`. | |
| **CRS-06** | P0 | Khóa học | Mở khóa tuyến tính bài tiếp theo | Bài 1 `unlocked`, bài 2 `locked` | Tại `/courses/ky-nang-mem/learn`, bài 2 bị `disabled`. Gọi API `POST /api/v1/learning/lessons/{id_bai_2}/attempt` trả `403`. | Chặn cả UI lẫn API; kiểm tra `GET /learning/sections/{id}` trả `course_id` và không có field legacy. |
| **CRS-07** | P1 | Khóa học | Kiểm tra bảo mật đáp án Quiz / bài tập khi lấy chi tiết | `GET /api/v1/learning/lessons/{quiz_id}` và `{video_id_có_bài_tập}` | HTTP `200`; mỗi phần tử `content.questions` chỉ có `text` và `options`; `content.review_game` không có `correct`/`explanation`; có `content.exercise_enabled`, `content.exercisable`, `content.exercise_pass_threshold`. | Chống xem trộm đáp án qua DevTools Network. |
| **THEO-01** | P1 | Theory | Hoàn thành bài Lý thuyết lần đầu | Bài `theory` đang `unlocked`; bấm `"Đã hiểu & Hoàn thành"` | `POST /attempt` `{completed: true}` → `200`, `score=100`, `passed=true`, `xp_earned >= 15`, `next_lesson` trả bài 2 và mở khóa bài 2. | |
| **THEO-02** | P2 | Theory | Học lại bài Lý thuyết đã đạt (`passed`) | Bài `theory` đã có `status = 'passed'` | `POST /attempt` → `200`, `passed=true`, nhưng **`xp_earned = 0`** (không cho cày trùng XP). | |
| **QUIZ-01** | P1 | Quiz | Kiểm tra từng câu trắc nghiệm (đúng & sai) | Chọn đáp án và bấm `"Kiểm tra đáp án"` | `POST /check-answer` → `200` trả `correct`, `correct_answer`, `selected_answer`, `explanation`, `lives_count`, `is_out_of_lives`. UI hiện banner `"Chính xác!"` hoặc `"Chưa đúng"` kèm đáp án đúng và giải thích. Câu sai trừ 1 tim; kiểm tra lại cùng `session_id` + câu không trừ thêm tim. | |
| **QUIZ-02** | P1 | Quiz | Gọi `check-answer` với bài không phải Quiz hoặc câu hỏi ngoài biên | `lesson` type `theory`/`writing` hoặc `question_index = 99` | Sai loại bài trả `422` (`"Bài học này không phải trắc nghiệm."`); sai index trả `404` (`"Không tìm thấy câu hỏi."`); bài khóa trả `403`. | |
| **QUIZ-03** | P0 | Quiz | Nộp bài Quiz đạt ngưỡng & nhận thưởng Combo | Bài Quiz `pass_threshold = 70`, `combo_enabled = true`, trả lời đúng toàn bộ câu | `POST /attempt` → `200`, `score = 100`, `passed = true`, `xp_bonus = min(5, max(0, longestCombo - 1))`, mở khóa bài sau, tăng `current_streak`. | |
| **QUIZ-04** | P0 | Quiz | Nộp bài Quiz dưới ngưỡng đạt (`score < 70`) | Bài Quiz trả lời sai dưới 70% (chưa check trước hoặc check bằng session) | API trả `200`, `passed = false`, `xp_earned = 0`, tiến độ sang `failed`, tim giảm theo số câu sai được ghi nhận (tối đa về 0). | **Lưu ý Bug #1:** UI vẫn bật popup `"Chúc mừng bạn!"`. |
| **WRT-01** | P1 | Writing | Nhập bài viết dưới 20 ký tự (biên dưới) | Nhập 19 ký tự trên UI / gửi API 19 ký tự | UI hiển thị `"Cần thêm 1 ký tự nữa"` và vô hiệu hóa nút `"Nộp bài & Chấm AI"`. Gọi API trực tiếp trả `422` (`"Bài viết quá ngắn. Vui lòng viết ít nhất 20 ký tự."`). | Kiểm tra thêm case rỗng (422) & > 10.000 ký tự (422). |
| **WRT-02** | P1 | Writing | Nộp bài viết khi chưa cấu hình AI provider | `GEMINI_API_KEY`/provider trống trên server; bài viết ≥ 20 ký tự | API trả `503` (`"Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên."`), không tạo attempt. | Kiểm tra Bug #2 trên UI. |
| **WRT-03** | P0 | Writing | Nộp bài viết hợp lệ có AI key thật | Bài viết đạt chất lượng tốt theo `rubric` | API `200`, `score` 0–100, `ai_feedback` có đủ `summary`, `strengths`, `improvements`. Nếu `>= 70`: `passed=true`, cộng XP & mở khóa bài sau. | Kiểm tra dữ liệu lưu trong `user_lesson_attempts`. |
| **VID-01** | P1 | Video | Hoàn thành bài Video không có bài tập | Mở bài `video` tại `/courses/tu-duy-phan-bien/learn` (không bật bài tập) | Khi video kết thúc hoặc bấm nút `"Hoàn thành bài học"`, gọi `POST /attempt` `{completed: true}`. Trước/sau khi video kết thúc đều có thể hoàn thành bằng nút ở thanh điều hướng dưới. | |
| **VID-02** | P0 | Video | Nộp hoàn thành bài Video (`type = 'video'`) không có bài tập | Video kết thúc hoặc bấm nút `"Hoàn thành bài học"` | API `200`, `score = 100`, `passed = true`, cộng `+xp_reward` (ví dụ `+15 XP`), mở khóa bài tiếp theo. | |
| **VID-03** | P0 | Video + Exercise | Video có bài tập `review_game` | Mở bài `video` có `exercise_enabled = true` và `review_game` | Video kết thúc gọi `POST /attempt` `{completed: true}` (không tự mở bài tập); trước khi `passed`, nút `"Làm bài tập"` dưới video và `"Bài tập"` ở sidebar bị disabled kèm thông báo `"Hoàn thành bài học trước để mở khóa bài tập ôn tập."` (URL `?mode=exercise` vẫn hiển thị bài học). Sau khi bài `passed`, nút đổi thành `"Ôn tập lại"`, mở `LessonExercise`; hoàn thành bài tập không cộng XP và giữ nguyên `status = 'passed'`. | |
| **EXER-01** | P0 | Exercise | Bắt đầu bài tập và bảo mật câu hỏi | `POST /api/v1/learning/lessons/{id}/exercise/start` với user đã hoàn thành bài (`status = 'passed'`) | `200` trả `attempt_id`, `total_questions`, `questions`, `lives_count`, `lives_max`, `lives_refill_at`; `questions` không có `correct`/`explanation`. | Bài bị khóa/chưa có progress trả `403` `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."`; bài `unlocked`/`in_progress`/`failed` trả `403` `"Bạn cần hoàn thành bài học trước khi làm bài tập."`; bài không bật/không có câu trả `404` `"Bài học này không có bài tập."` |
| **EXER-02** | P0 | Exercise | Trả lời sai bị trừ tim & idempotency | Gọi `POST .../exercise/answer` với `attempt_id`, `question_index`, `answer` | `200` trả `correct=false`, `correct_answer`, `explanation`, `selected_answer`, `lives_count` giảm 1, `answered_count`, `attempt_status`. Gọi lại cùng `attempt_id` + `question_index` không trừ thêm tim và không tạo thêm bản ghi `lesson_exercise_answers`. | |
| **EXER-03** | P0 | Exercise | Nộp bài tập đạt ngưỡng (bài đã `passed`), không nhận XP và nộp lại idempotent | Bài học đã `passed`; trả lời đủ các câu rồi `POST .../exercise/finish` `{attempt_id}` | `200` trả `score`, `passed=true`, `correct_count`, `wrong_count`, `xp_earned=0`, `milestone_bonus=0`, `next_lesson`, `results`, `lives_*`; `user_lesson_progress` giữ `status = 'passed'` và cập nhật `best_score`. Gọi `finish` lần 2 trả `200` với `xp_earned = 0`, `score` giữ nguyên, không cộng XP lần nữa. | `score = round(correct/total * 100)`; `LessonExerciseService` chỉ chạy sau khi bài `passed`. |
| **EXER-04** | P0 | Exercise | Hết tim giữa bài tập & câu cuối dùng tim cuối | Hết tim ở câu chưa cuối / hết tim ở câu cuối cùng | Câu chưa cuối: `is_out_of_lives=true`, `attempt_status="out_of_lives"`; các lệnh `answer` câu tiếp, `finish`, `start` mới trả `422 errors.lives`. Câu cuối: `is_out_of_lives=false`, `attempt_status="in_progress"`, vẫn `finish` được (`200`, có thể `passed=false`, `score=0`). | |
| **EXER-05** | P1 | Exercise | Nộp thiếu câu / validation | `finish` khi chưa trả lời đủ câu; thiếu `attempt_id`/`question_index`/`answer`; sai `attempt_id` user khác | `422 errors.answers` `"Bạn cần trả lời hết các câu hỏi trước khi nộp bài."`; lỗi validate `422`; attempt sai trả `404` `"Không tìm thấy lượt làm bài."`. | |
| **EXER-06** | P0 | Exercise | Chặn làm bài tập khi chưa hoàn thành bài học (API) | User có progress `unlocked`/`in_progress`/`failed`; gọi lần lượt `exercise/start`, `exercise/answer`, `exercise/finish` | Cả 3 trả `403` `"Bạn cần hoàn thành bài học trước khi làm bài tập."`; không tạo attempt, không đổi trạng thái bài học sang `passed`, không cộng XP. Sau khi bài `passed` (qua `/attempt`), `exercise/start` trả `200`. | Chạy Pest `LessonExerciseTest`. |
| **GAMI-01** | P0 | Lives | Trừ tim liên tiếp về 0 và chặn nộp bài | Trả lời sai 5 câu (Quiz/Exercise) hoặc gọi `POST /learning/lives/consume` 5 lần | Lần thứ 5: `lives_count = 0`, `lives_refill_at = now + 24h`. Lần nộp/kiểm tra tiếp theo bị chặn HTTP `422` (`errors.lives`); gọi `consume` khi đã 0 tim cũng `422`. | |
| **GAMI-02** | P1 | Lives | Tự động hồi phục 5 tim sau 24 giờ | Chỉnh `lives_refill_at` về quá khứ rồi gọi `GET /learning/gamification` | API trả `lives_count = 5`, `lives_refill_at = null`, cho phép nộp/kiểm tra bài trở lại. | |
| **GAMI-03** | P1 | XP & Streak | Thưởng Milestone cuối chặng & Hệ số nhân XP | `milestone_bonus_enabled = true` ở bài cuối chặng; `xp_multiplier = 2.00` | `milestone_bonus = 10`; `xp_earned = round((baseXp + xpBonus + 10) * 2.00)`; `GET /streak` ghi nhận `completed_today = true`, `current_streak >= 1`. | |
| **GAMI-04** | P1 | Leaderboard | Bảng xếp hạng theo kỳ và thứ hạng cá nhân | Nhiều user có `xp_earned` khác nhau; mở `/achievements` & `GET /learning/leaderboard?period=week\|month\|all` | `rankings` sắp xếp giảm dần theo XP kỳ (tối đa 20), `user_rank` khớp vị trí thực tế; `week` lọc theo `tier`, `month`/`all` toàn hệ thống; trả đủ `period`, `total_participants`, `user_xp`, `season_ends_at`, `days_remaining`. | |
| **HIST-01** | P2 | History | Xem lịch sử các lần nộp bài của một bài học | Nộp bài nhiều lần rồi gọi `GET /learning/lessons/{id}/attempts` | API `200` trả paginator (`data`, `current_page`, `last_page`, `per_page`, `total`), phần `data` theo `attempt_number` giảm dần, chỉ chứa dữ liệu của user đang đăng nhập. `per_page` mặc định `20`, kẹp `[1, 100]`. | |

---

## 7. Hướng dẫn chuẩn bị môi trường test và quy tắc PASS/FAIL

1. **Chuẩn bị dữ liệu CSDL để test đầy đủ cả 2 khóa học (`tu-duy-phan-bien` và `ky-nang-mem`):**
   - Trong `backend/.env`, đảm bảo `APP_ENV=local` (không phải `testing`) trước khi chạy `php artisan migrate:fresh --seed` để migration video *Tư duy phản biện* được nạp cùng `CourseSeeder` (*Kỹ năng mềm* 7 chặng).
   - Muốn test bài `writing` với AI thật (`AnswerGrader`), cần cấu hình provider AI hợp lệ trong `backend/.env` (ví dụ `GEMINI_API_KEY`).
   - Nếu muốn test bài tập sau bài học trên dữ liệu video đã có, chạy migration ngày `2026_12_17_085910` ở môi trường `local` (không chạy ở `testing`) hoặc cấu hình `content_json.review_game` + `exercise_enabled` qua API admin.
2. **Quy tắc kết luận PASS / FAIL:**
   - Một ca kiểm thử chỉ được đánh dấu **PASS** khi đồng thời thỏa mãn **HTTP Status**, **JSON Response Schema/Message** và **Hiển thị thực tế trên giao diện**.
   - Với các ca liên quan đến **Bug #1–#3** đã liệt kê ở Mục 5, Tester thực hiện chạy test, chụp ảnh màn hình + bản ghi Network (`Request/Response`) làm bằng chứng và đánh dấu **FAIL** kèm mã lỗi tương ứng để đội Dev xử lý trước khi nghiệm thu Release.
