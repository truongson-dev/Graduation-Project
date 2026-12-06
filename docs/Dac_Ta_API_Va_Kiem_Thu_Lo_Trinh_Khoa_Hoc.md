# ĐẶC TẢ API VÀ KIỂM THỬ CHỨC NĂNG
## TÍNH NĂNG LỘ TRÌNH KHÓA HỌC CỦA SINH VIÊN (LEARNING PATH & GAMIFICATION)

**Mục tiêu:** Cung cấp cho đội ngũ Tester/QA hợp đồng API, quy tắc nghiệp vụ, trạng thái giao diện UI/UX, các lưu ý/lỗi hiện hữu từ mã nguồn và bộ ca kiểm thử dương/âm có thể kiểm chứng trực tiếp trên nhánh `dev` cho phân hệ **Lộ trình khóa học của sinh viên**.

| Thông tin | Giá trị |
| :--- | :--- |
| **Sản phẩm** | SoftSkill AI – Graduation Project |
| **Phân hệ bàn giao** | Lộ trình khóa học & Trò chơi hóa (Courses, Learning Path, Lesson Runner, Gamification) |
| **Nguồn đối chiếu** | Mã nguồn nhánh `dev` (`backend/app/Http/Controllers/Api/V1/Learning/*`, `backend/app/Services/Learning/*`, `frontend/src/features/learning/*`, `frontend/src/features/landing/pages/Courses*.tsx`) |
| **API gốc** | `http://localhost:8000/api/v1` |
| **Frontend URLs** | `/courses`, `/courses/:slug`, `/courses/:slug/learn`, `/courses/:slug/learn/lesson`, `/achievements` |
| **Xác thực trình duyệt** | Laravel Sanctum Stateful Session Cookie + CSRF (`withCredentials: true`, `X-XSRF-TOKEN`) |
| **Xác thực token** | `Authorization: Bearer {token}` (Access Token mặc định 15 phút; Refresh Token 30 ngày) |
| **Ngày lập** | 06/12/2026 |

---

## 1. Phạm vi bàn giao và quy ước chung

### 1.1. Phạm vi chức năng thuộc bản bàn giao
Tài liệu này bao phủ toàn bộ hành trình học tập của **Sinh viên (`student`)** trên lộ trình khóa học:
1. Xem danh mục khóa học công khai (`/courses`) và chi tiết khóa học (`/courses/:slug`).
2. Xem bản đồ lộ trình các chặng (`sections`) và bài học (`lessons`) theo tiến độ cá nhân (`/courses/:slug/learn`).
3. Thực hiện các dạng bài học: **Lý thuyết (`theory`)**, **Trắc nghiệm (`quiz`)**, **Tự luận chấm AI (`writing`)**, **Video bài giảng (`video`)**.
4. Theo dõi hệ thống **Gamification**: Điểm kinh nghiệm (`XP`), hệ số nhân (`xp_multiplier`), thưởng combo/milestone, tim (`lives_count` tối đa 5, hồi sau 24h), chuỗi ngày học (`streak`) và bảng xếp hạng tuần (`/achievements`).

> **Lưu ý phân biệt route cũ (Legacy):**
> - Route `/learning-path` tự động chuyển hướng (`Navigate replace`) về `/courses`.
> - Route `/learning/lesson/:id` (`LessonPage.tsx`) là giao diện prototype tĩnh cũ (dùng dữ liệu cứng 5 câu mẫu `SOFT_SKILLS_PROBLEMS` và `localStorage`, **không gọi API backend**). Tester **không** dùng `/learning/lesson/:id` để nghiệm thu API lộ trình học tập; mọi ca kiểm thử API và tiến độ thật phải thực hiện trên `/courses/:slug/learn`.

### 1.2. Quy ước API và kiểm thử chung

| Hạng mục | Quy ước hiện tại trong mã nguồn |
| :--- | :--- |
| **Envelope JSON** | Mọi endpoint `/api/v1/courses` và `/api/v1/learning/*` đều trả về bọc trong `{"data": ...}`. |
| **Chưa đăng nhập** | Toàn bộ endpoint `/api/v1/learning/*` yêu cầu `auth:sanctum`; thiếu session/token trả HTTP `401` (`{"message":"Unauthenticated."}`). Riêng `GET /api/v1/courses` là **Public**. |
| **Không tìm thấy bản ghi** | Truy vấn `findOrFail` / `firstOrFail` khi `slug` không tồn tại, `is_active = false`, hoặc `section_id`/`lesson_id`/`question_index` không tồn tại sẽ trả HTTP `404`. |
| **Validation lỗi đầu vào** | HTTP `422` kèm cấu trúc `{"message": "...", "errors": {"field": ["..."]}}`. |
| **Bài học đang bị khóa** | HTTP `403` khi gọi `check-answer` hoặc `attempt` vào bài chưa mở khóa. |
| **Thiếu cấu hình AI** | HTTP `503` khi nộp bài `writing` nhưng server chưa cấu hình API key của provider (`GEMINI_API_KEY`). |

---

## 2. Dữ liệu khởi tạo và quy tắc nghiệp vụ cốt lõi

### 2.1. Dữ liệu khóa học sau khi chạy `migrate` và `db:seed`
Tester cần nắm rõ 2 nguồn dữ liệu khóa học đang tồn tại trong hệ thống:
1. **Khóa học đang hiển thị công khai trên `/courses`:**
   - **`tu-duy-phan-bien` (*Tư duy phản biện*):** Tạo bởi migration `2026_12_05_000001_import_critical_thinking_videos.php` (chú ý: migration này bỏ qua khi `APP_ENV=testing`). Gồm **5 chặng (sections)** và **19 bài học dạng `video`** (`pass_threshold = 0`, `xp_reward = 15`), trỏ tới tệp tĩnh `/videos/critical-thinking/<tên-file>.mp4`.
2. **Các khóa học bị ẩn khỏi danh sách công khai bởi `courseVisibility.ts`:**
   - `frontend/src/features/learning/courseVisibility.ts` định nghĩa `RETIRED_MOCK_COURSE_SLUGS` ẩn 4 slug khỏi `/courses`: `ky-nang-mem`, `nghe-thuat-dat-cau-hoi`, `thuyet-trinh-cuon-hut`, `phong-van-chuyen-nghiep`.
   - Tuy nhiên, sau khi chạy `php artisan db:seed`, `LearningPathSeeder` vẫn tạo đầy đủ lộ trình **`ky-nang-mem`** (*Kỹ năng mềm*) trong CSDL gồm **7 chặng (sections)** và **24 bài học** thuộc 3 loại `theory`, `quiz` (có `combo_enabled: true`), `writing` (có `milestone_bonus_enabled: true` ở bài cuối mỗi chặng).
   - **Cách test đầy đủ `theory` / `quiz` / `writing` trên UI:** Sau khi đăng nhập, Tester truy cập trực tiếp URL **`/courses/ky-nang-mem/learn`** (vì API `GET /learning/paths/ky-nang-mem` vẫn hoạt động bình thường với `is_active = true`), hoặc kiểm tra trực tiếp qua API/Postman.

### 2.2. Quy tắc mở khóa tuyến tính (Linear Unlock)
- Khi lần đầu gọi `GET /api/v1/learning/paths`, `GET /api/v1/learning/paths/{slug}` hoặc `GET /api/v1/learning/progress`, `ProgressService::initializeForUser()` tự động:
  - Tạo bản ghi `user_gamification` (`total_xp = 0`, `lives_count = 5`, `tournament_tier = 'Đồng'`).
  - Mở khóa (`status = 'unlocked'`) **bài học đầu tiên (`sort_order` nhỏ nhất) của chặng đầu tiên (`sort_order` nhỏ nhất)**.
- Các bài học còn lại mặc định trả trạng thái `'locked'`.
- Trạng thái của từng chặng (`section.status`):
  - `'complete'`: Tất cả bài học trong chặng đều có trạng thái `'passed'`.
  - `'current'`: Chặng đầu tiên tính theo `sort_order` chưa hoàn thành hết.
  - `'locked'`: Các chặng nằm sau chặng `'current'`.
- Khi sinh viên vượt qua (`passed = true`) một bài học: `ProgressService::unlockNext()` tự động mở khóa bài có `sort_order` kế tiếp trong cùng chặng; nếu đã là bài cuối chặng thì mở khóa bài đầu tiên của chặng tiếp theo.

### 2.3. Quy tắc tính điểm, XP, Tim (Lives), Streak và Giải đấu
- **Ngưỡng đạt (`pass_threshold`):**
  - `theory`: Tự động đạt `score = 100`, `passed = true`.
  - `quiz`: `score = round((correctCount / totalQuestions) * 100)`, đạt khi `score >= pass_threshold` (mặc định `70`).
  - `writing`: Chấm bởi AI Agent `AnswerGrader` (thang `0–100`), đạt khi `score >= pass_threshold` (mặc định `70`).
  - `video`: **Xem Mục 5 (Bug #1)** — `LessonAttemptService` hiện chưa có nhánh xử lý `LessonType::Video`.
- **Thưởng XP (chỉ cộng ở lần đạt đầu tiên — `!$alreadyPassed`):**
  - `baseXp = max(10, lesson.xp_reward)`.
  - `milestoneBonus = +10 XP` nếu bài là bài cuối chặng (`sort_order >= sectionLessonCount`) và `content_json.milestone_bonus_enabled === true`.
  - `xpBonus` (Quiz Combo): Nếu `type === 'quiz'` và `content_json.combo_enabled === true`, tính chuỗi trả lời đúng liên tiếp dài nhất (`longestCombo`): `xpBonus = min(5, max(0, longestCombo - 1))`.
  - Hệ số nhân (`xp_multiplier`): Giá trị trong `[1.00, 3.00]`; tổng XP cộng vào tài khoản là `round((baseXp + xpBonus + milestoneBonus) * xp_multiplier)`. Làm lại bài đã `passed` trả `xp_earned = 0`.
- **Tim (`lives_count`):**
  - Tối đa `5` tim. Mỗi lần nộp bài **không đạt (`passed = false`)** bị trừ 1 tim.
  - Khi `lives_count` về `0`, server đặt `lives_refill_at = now + 24 giờ` và từ chối mọi lượt nộp bài mới với HTTP `422`. Khi qua mốc `lives_refill_at`, gọi lại API gamification/attempt sẽ tự hồi đủ `5` tim (lazy refill).
- **Chuỗi ngày học (`streak`) & Giải đấu tuần (`leaderboard`):**
  - Mỗi lần vượt qua bài học, `lessons_completed` của ngày hôm nay tăng 1; `current_streak` đếm số ngày liên tiếp có `lessons_completed > 0` tính ngược từ hôm nay (hoặc hôm qua nếu hôm nay chưa học).
  - Bảng xếp hạng tuần lấy **Top 20** người dùng có tổng `xp_earned` cao nhất từ đầu tuần (`startOfWeek`), theo 10 bậc: `Đồng → Bạc → Vàng → Lam Ngọc → Hồng Ngọc → Ngọc Lục Bảo → Thạch Anh Tím → Ngọc Trai → Hắc Diệu Thạch → Kim Cương`.

---

## 3. Đặc tả hợp đồng API chi tiết

### 3.1. Danh mục khóa học công khai

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Endpoint** | `GET /api/v1/courses` |
| **Xác thực** | Không yêu cầu (Public) |
| **Thành công (`200 OK`)** | `{ "data": [{ id, title, slug, description, subtitle, cover_image_url, audience, level, duration, objectives, sections: [{id, title, subtitle, lessons_count}], sections_count, lessons_count, is_active }] }` |
| **Ghi chú** | Chỉ trả các `LearningPath` có `is_active = true`, sắp theo `sort_order`. |

### 3.2. Lộ trình, Chặng học và Chi tiết Bài học (`auth:sanctum`)

| Method & URI | Mô tả & Payload `200 OK` | Lỗi cần kiểm tra |
| :--- | :--- | :--- |
| `GET /api/v1/learning/paths` | Danh sách lộ trình đang `is_active=true` kèm tiến độ: `[{ id, title, slug, description, sections_count, user_progress: { completed_sections, total_sections, percentage } }]`. | `401` nếu chưa đăng nhập. |
| `GET /api/v1/learning/paths/{slug}` | Chi tiết lộ trình + khởi tạo mở khóa bài 1 nếu user mới. Trả `{ data: { id, title, slug, description, sections: [{ id, title, subtitle, icon, sort_order, lessons_count, status, progress: { completed, total } }], summary: { completed_sections, total_sections, completed_lessons, total_lessons, percentage, next_lesson } } }`. | `401` chưa đăng nhập; `404` nếu `slug` không tồn tại hoặc `is_active=false`. |
| `GET /api/v1/learning/sections/{id}` | Chi tiết chặng và danh sách bài học: `{ data: { id, learning_path_id, title, subtitle, icon, sort_order, lessons: [{ id, title, type, sort_order, pass_threshold, xp_reward, status, best_score, completed_at }] } }`. | `401` chưa đăng nhập; `404` nếu `id` không tồn tại hoặc không phải số. |
| `GET /api/v1/learning/lessons/{id}` | Chi tiết bài học để hiển thị: `{ data: { id, title, type, pass_threshold, xp_reward, section: { id, title }, status, best_score, content } }`. **Bảo mật Quiz:** Trường `content.questions` bị lọc chỉ giữ `text` và `options` (xóa hoàn toàn `correct` và `explanation`). | `401` chưa đăng nhập; `404` nếu `id` không tồn tại. |
| `GET /api/v1/learning/progress` | Tóm tắt tiến độ tổng thể (ưu tiên slug `'ky-nang-mem'`, nếu không có thì lấy lộ trình active đầu tiên). Nếu không có lộ trình nào trả các bộ đếm bằng `0` và `next_lesson: null`. | `401` chưa đăng nhập. |

### 3.3. Kiểm tra từng câu trắc nghiệm (`check-answer`)

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Request** | `POST /api/v1/learning/lessons/{id}/check-answer` (`auth:sanctum`) |
| **Body JSON** | `{ "question_index": 0, "answer": 1 }` (cả hai đều `required \| integer \| min:0`) |
| **Thành công (`200 OK`)** | `{ "data": { "correct": true, "correct_answer": 1, "explanation": "..." } }` |
| **Lỗi nghiệp vụ** | - `422`: `"Bài học này không phải trắc nghiệm."` (nếu `type !== 'quiz'`) hoặc lỗi validate trường.<br>- `403`: `"Bài học này đang bị khóa."` (nếu chưa có progress hoặc `status === 'locked'`).<br>- `404`: `"Không tìm thấy câu hỏi."` (nếu `question_index` vượt số câu hỏi) hoặc không có lesson. |

### 3.4. Nộp bài học & Lịch sử làm bài (`attempt`)

| Thuộc tính | Đặc tả |
| :--- | :--- |
| **Request** | `POST /api/v1/learning/lessons/{id}/attempt` (`auth:sanctum`) |
| **Body theo loại bài** | - **Theory / Video:** `{ "completed": true }` (`completed`: nullable boolean)<br>- **Quiz:** `{ "answers": [0, 2, 1] }` (`answers`: required array; `answers.*`: nullable integer ≥ 0)<br>- **Writing:** `{ "content": "Đoạn văn tối thiểu 20 ký tự..." }` (`content`: required string, `min:20`, `max:10000`) |
| **Validation `422` chính xác** | - Thiếu `answers`: `"Vui lòng chọn câu trả lời cho các câu hỏi."`<br>- Thiếu `content`: `"Nội dung bài viết không được để trống."`<br>- `content` < 20 ký tự: `"Bài viết quá ngắn. Vui lòng viết ít nhất 20 ký tự."`<br>- `content` > 10.000 ký tự: `"Bài viết không được vượt quá 10,000 ký tự."` |
| **Lỗi nghiệp vụ** | - `422` khi hết tim (`lives_count <= 0`): `errors.lives = ["Bạn đã hết tim. Vui lòng đợi thời gian hồi phục hoặc quay lại sau."]`<br>- `403` khi bài học bị khóa: `"Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước."`<br>- `503` khi bài `writing` nhưng chưa có AI key: `"Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên."` |
| **Thành công (`200 OK`)** | `{ "data": { "attempt_id": 12, "score": 85, "passed": true, "xp_earned": 25, "xp_bonus": 0, "milestone_bonus": 0, "results": [...] \| null, "ai_feedback": { "summary": "...", "strengths": [...], "improvements": [...] } \| null, "next_lesson": { "id": 5, "title": "..." } \| null } }` |
| **Lịch sử làm bài** | `GET /api/v1/learning/lessons/{id}/attempts` → `200 { "data": [...] }` sắp xếp theo `attempt_number` giảm dần. |

### 3.5. Gamification, Tim, Streak và Bảng xếp hạng (`auth:sanctum`)

| Method & URI | Payload `200 OK` & Quy tắc |
| :--- | :--- |
| `GET /api/v1/learning/gamification` | `{ data: { total_xp, xp_multiplier, current_streak, longest_streak, lives_count, lives_max: 5, lives_refill_at, tournament_tier, tournament_rank } }`. Tự động kiểm tra và hồi 5 tim nếu đã qua `lives_refill_at`. |
| `POST /api/v1/learning/lives/consume` | Trừ 1 tim (nếu `lives_count > 0`); đặt `lives_refill_at = now + 24h` khi về 0. Trả `{ data: { lives_count, lives_max: 5, lives_refill_at } }`. |
| `GET /api/v1/learning/streak` | `{ data: { current_streak, longest_streak, this_week: [{ day: "T2".."CN", date, completed, xp }], completed_today } }`. |
| `GET /api/v1/learning/leaderboard` | `{ data: { tier, tier_order, next_tier, week_start, week_end, rankings: [{ rank, user_id, user_name, avatar_url, xp_this_week }], user_rank, user_xp_this_week, promotion_limit, relegation_start } }`. |

---

## 4. Nội dung hiển thị trên màn hình (UI Expectations)

Tester phải đối chiếu đồng thời HTTP Response trong tab Network và nội dung hiển thị thực tế trên màn hình:

| Màn hình / Thành phần | Trạng thái / Tình huống | Nội dung hiển thị chuẩn theo mã nguồn Frontend |
| :--- | :--- | :--- |
| **`/courses`** (`LandingCoursesGrid`) | Không có khóa học nào được phép hiển thị | `"Chưa có khóa học được xuất bản."` |
| **`/courses/:slug`** (`CourseDetailPage`) | Đang tải / Không tìm thấy slug | Đang tải: `"Đang tải thông tin khóa học…"`<br>Không thấy: `"Không tìm thấy khóa học"` và nút `"Quay lại danh sách khóa học"`. |
| **`/courses/:slug/learn`** (`CourseLessonPage`) | Danh sách chặng & bài học | Tiêu đề `"Chọn một bài học để bắt đầu"`; bài bị khóa có class `opacity-40 cursor-not-allowed` và thuộc tính `disabled`. |
| **`CourseLessonPage`** | Đang tải / Lỗi mở bài | Đang tải chặng: `"Đang tải bài học..."`<br>Đang tải bài: `"Đang tải nội dung bài học..."`<br>Lỗi / bài bị khóa: `"Bài học chưa được mở khóa hoặc không tồn tại."` |
| **`VideoContent`** | Chưa xem hết ≥ 90% video / Lỗi video | Khi chưa xem đủ 90%: nút `"Đã xem & Hoàn thành"` bị khóa (`disabled`) kèm dòng `"Hãy xem gần hết video để mở khóa bài tiếp theo."`<br>Khi thiếu/hỏng file video: `"Không thể phát video bài giảng"` và `"Video chưa được cấu hình hoặc không tồn tại."` |
| **`TheoryContent`** | Đọc lý thuyết | Nút `"Đã hiểu & Hoàn thành"`, khi đang gửi hiển thị `"Đang lưu tiến trình..."`. |
| **`QuizContent`** | Làm trắc nghiệm | Tiến độ `"Câu hỏi X / Y"`; nút `"Kiểm tra đáp án"` → banner `"Chính xác!"` hoặc `"Chưa đúng"` + `"Đáp án đúng: A/B/C/D"` + giải thích; nút `"Câu tiếp theo"` ở câu giữa và `"Nộp bài trắc nghiệm"` ở câu cuối. |
| **`WritingContent`** | Làm tự luận AI | Nút ẩn/hiện `"Xem tiêu chí chấm điểm"` / `"Ẩn tiêu chí chấm điểm"`; bộ đếm `"{wordCount} từ · {charCount} / 20 ký tự tối thiểu"`; dưới 20 ký tự hiện `"Cần thêm {20 - charCount} ký tự nữa"` và khóa nút `"Nộp bài & Chấm AI"`; khi đang chấm hiện `"AI đang chấm bài và phân tích nhận xét... (có thể mất 10-20 giây)"`. |
| **`CourseLessonPage` Modal** | Sau khi nộp bài thành công | Tiêu đề `"Chúc mừng bạn!"`, thông báo `+{xp_earned} XP`, dòng combo/milestone (nếu > 0), nút `"Ôn tập lại"` và `"Tiếp tục bài tiếp theo"` / `"Xem lộ trình"`. *(Xem Cảnh báo Bug #2 ở Mục 5)*. |

---

## 5. Cảnh báo kỹ thuật & Lỗi hiện hữu (Known Issues / Gaps)

Trong quá trình rà soát mã nguồn nhánh `dev`, phát hiện **7 vấn đề thực tế** ảnh hưởng trực tiếp đến quá trình kiểm thử UI/E2E. Tester cần nắm rõ để ghi nhận đúng bằng chứng lỗi (Bug Report) thay vì nhầm là lỗi môi trường:

1. **[BLOCKER – Bug #1] Bài học dạng `video` luôn bị chấm rớt (`score = 0, passed = false`) và trừ tim khi nộp:**
   - Khóa công khai duy nhất hiện tại (`tu-duy-phan-bien`) gồm 19 bài `video`.
   - Tuy nhiên trong `LessonAttemptService::submit()` (`backend/app/Services/Learning/LessonAttemptService.php`, dòng 55–130), cấu trúc `switch ($lesson->type)` **chỉ hỗ trợ `Theory`, `Quiz`, `Writing`**, hoàn toàn thiếu `case LessonType::Video`. Do đó khi sinh viên xem xong 90% video và bấm *"Đã xem & Hoàn thành"*, backend giữ mặc định `$score = 0; $passed = false;`, trừ 1 tim của sinh viên và **không mở khóa bài tiếp theo**.
2. **[CRITICAL – Bug #2] `CourseLessonPage` luôn hiện modal `"Chúc mừng bạn!"` kể cả khi trượt (`passed = false`) và bỏ sót nhận xét AI:**
   - Trong `CourseLessonPage.tsx` (dòng 64–80, 130–149), hàm `advanceAfterCompletion` mở hộp thoại `"Chúc mừng bạn!"` vô điều kiện mà không kiểm tra `completion.passed`.
   - Hệ quả: Khi nộp bài Quiz/Writing không đạt (`passed: false`, `xp_earned: 0`), giao diện vẫn chúc mừng hoàn thành `+0 XP` và không hiển thị `score`, `ai_feedback` (`summary`, `strengths`, `improvements`) hay nút *"Thử lại"* (component `LessonResultModal.tsx` đã viết sẵn đầy đủ phần này nhưng chưa được gắn vào `CourseLessonPage`).
3. **[CRITICAL – Bug #3] `CourseLessonPage` và `QuizContent` chưa hiển thị thông báo lỗi API và số tim còn lại:**
   - `CourseLessonPage.tsx` chưa có callback `onError` cho `attemptMutation` và `QuizContent.tsx` chưa hiển thị lỗi khi `checkAnswer` trả `403`/`422`/`404`. Nếu sinh viên hết tim (`422`) hoặc thiếu `GEMINI_API_KEY` (`503`), bấm nút nộp bài không hiện thông báo lỗi rõ ràng trên màn hình. Đồng thời trang học chưa gắn `GamificationSidebar` để xem số tim/XP/streak trực tiếp.
4. **[MAJOR – Bug #4] Lỗi định vị chặng và số thứ tự bài khi mở `?lesson={id}` ở chặng 2 trở đi:**
   - Trong `CourseLessonPage.tsx` (dòng 22–51), `selectedSectionId` mặc định giữ chặng đầu tiên (`sections[0]`), nên nếu người dùng mở thẳng `?lesson={id}` thuộc chặng 2+, `lessons` vẫn là của chặng 1 làm `lessonIndex = -1`, giao diện hiển thị `"BÀI HỌC 0"`.
5. **[MAJOR – Bug #5] Lỗi giữ trạng thái `checked` khi bấm `"Câu trước"` trong `QuizContent`:**
   - Trong `QuizContent.tsx` (dòng 45–49), hàm `handlePrev()` chỉ giảm `currentIndex` mà không lưu theo từng câu hoặc reset `checked`. Nếu sinh viên kiểm tra đáp án câu 2 rồi bấm `"Câu trước"` quay lại câu 1, banner kết quả của câu 2 vẫn hiển thị trên câu 1 và khóa thao tác chọn đáp án.
6. **[MEDIUM – Bug #6] Thiếu tự khởi tạo tiến độ khi gọi trực tiếp `/sections/{id}` hoặc `/lessons/{id}`:**
   - `ProgressService::initializeForUser()` chỉ được gọi ở `/learning/paths`, `/learning/paths/{slug}` và `/learning/progress`. Nếu tài khoản mới gọi thẳng `GET /learning/sections/{id}` hoặc `POST /learning/lessons/{id}/attempt` trước khi gọi `/paths`, bài đầu tiên vẫn ở trạng thái `locked`.
7. **[INFO – Legacy/Mock] Các màn hình và thành phần không đồng bộ API thật:**
   - `/learning/lesson/:id` (`LessonPage.tsx`), `HomePage.tsx` (thanh tiến độ `60% · 3 / 5 bài` & flag `localStorage`) và `GamificationSidebar.tsx` (text cứng `"Cách nhóm thăng hạng 2 bậc!"`, nhiệm vụ ngày giả lập) chưa đồng bộ dữ liệu thật từ `/api/v1/learning/*`.

---

## 6. Ma trận ca kiểm thử bàn giao (Test Case Matrix)

| ID | Mức | Nhóm | Tình huống / Thao tác | Đầu vào / Điều kiện | Kết quả mong đợi (API & UI) | Ghi chú QA |
| :--- | :-: | :--- | :--- | :--- | :--- | :--- |
| **CRS-01** | P1 | Public | Xem danh mục khóa học công khai | Không cần đăng nhập; truy cập `/courses` & gọi `GET /api/v1/courses` | API `200` trả các path `is_active=true`. UI hiển thị khóa `tu-duy-phan-bien`, ẩn 4 slug trong `RETIRED_MOCK_COURSE_SLUGS`. | Kiểm tra cả khi chưa login. |
| **CRS-02** | P1 | Public | Xem chi tiết khóa học hợp lệ | Truy cập `/courses/tu-duy-phan-bien` | Hiển thị tên, mô tả, mục tiêu, đối tượng, danh sách 5 chặng; nút `"Bắt đầu học →"` trỏ tới `/courses/tu-duy-phan-bien/learn`. | Kiểm tra responsive desktop & mobile. |
| **CRS-03** | P2 | Public | Xem chi tiết khóa học không tồn tại | Truy cập `/courses/khong-ton-tai` | UI hiển thị `"Không tìm thấy khóa học"` và nút `"Quay lại danh sách khóa học"`. | |
| **SEC-01** | P0 | Auth | Truy cập API learning khi chưa đăng nhập | Guest (không cookie/token) gọi 10 endpoint `/api/v1/learning/*` | Toàn bộ trả HTTP `401 Unauthorized`; UI `/courses/:slug/learn` chuyển hướng về `/auth`. | |
| **PATH-01** | P0 | Lộ trình | Người dùng mới mở lộ trình lần đầu | Tài khoản mới chưa từng học gọi `GET /learning/paths/ky-nang-mem` | API `200`; `sections[0].status = "current"`, `sections[1..6].status = "locked"`; tự tạo `user_gamification` (`lives_count = 5`, `total_xp = 0`, `tier = "Đồng"`). | Bài 1 của chặng 1 phải ở trạng thái `unlocked`. |
| **PATH-02** | P1 | Lộ trình | Lấy chi tiết lộ trình slug sai / inactive | `GET /api/v1/learning/paths/slug-khong-ton-tai` | HTTP `404 Not Found`. | |
| **PATH-03** | P0 | Lộ trình | Mở khóa tuyến tính bài tiếp theo | Bài 1 `unlocked`, bài 2 `locked` | Tại `/courses/ky-nang-mem/learn`, bài 2 bị `disabled` (`opacity-40`). Gọi API `POST /lessons/{id_bai_2}/attempt` trả `403`. | Chặn cả UI lẫn API. |
| **PATH-04** | P1 | Lộ trình | Kiểm tra bảo mật đáp án Quiz khi lấy chi tiết | `GET /api/v1/learning/lessons/{quiz_id}` | HTTP `200`; mỗi phần tử trong `content.questions` chỉ có `text` và `options`, **không** chứa `correct` và `explanation`. | Chống xem trộm đáp án qua DevTools Network. |
| **THEO-01** | P1 | Theory | Hoàn thành bài Lý thuyết lần đầu | Bài `theory` đang `unlocked`; bấm `"Đã hiểu & Hoàn thành"` | `POST /attempt` `{completed: true}` → `200`, `score=100`, `passed=true`, `xp_earned >= 15`, `next_lesson` trả bài 2 và mở khóa bài 2. | |
| **THEO-02** | P2 | Theory | Học lại bài Lý thuyết đã đạt (`passed`) | Bài `theory` đã có `status = 'passed'` | `POST /attempt` → `200`, `passed=true`, nhưng **`xp_earned = 0`** (không cho cày trùng XP). | |
| **QUIZ-01** | P1 | Quiz | Kiểm tra từng câu trắc nghiệm (đúng & sai) | Chọn đáp án và bấm `"Kiểm tra đáp án"` | `POST /check-answer` → `200` trả `correct`, `correct_answer`, `explanation`. UI hiện banner `"Chính xác!"` hoặc `"Chưa đúng"` kèm đáp án đúng và giải thích. | Chú ý Bug #5 khi bấm `"Câu trước"`. |
| **QUIZ-02** | P1 | Quiz | Gọi `check-answer` với bài không phải Quiz hoặc câu hỏi ngoài biên | `lesson` type `theory`/`writing` hoặc `question_index = 99` | Sai loại bài trả `422` (`"Bài học này không phải trắc nghiệm."`); sai index trả `404` (`"Không tìm thấy câu hỏi."`); bài khóa trả `403`. | |
| **QUIZ-03** | P0 | Quiz | Nộp bài Quiz đạt ngưỡng & nhận thưởng Combo | Bài Quiz `pass_threshold = 70`, `combo_enabled = true`, trả lời đúng toàn bộ câu | `POST /attempt` → `200`, `score = 100`, `passed = true`, `xp_bonus = min(5, max(0, longestCombo - 1))`, mở khóa bài sau, tăng `current_streak`. | |
| **QUIZ-04** | P0 | Quiz | Nộp bài Quiz dưới ngưỡng đạt (`score < 70`) | Bài Quiz trả lời sai dưới 70% | API trả `200`, `passed = false`, `xp_earned = 0`, tiến độ sang `failed`, **`lives_count` giảm 1**. | **Lưu ý Bug #2:** UI hiện tại vẫn bật popup `"Chúc mừng bạn!"`. |
| **WRT-01** | P1 | Writing | Nhập bài viết dưới 20 ký tự (biên dưới) | Nhập 19 ký tự trên UI / gửi API 19 ký tự | UI hiển thị `"Cần thêm 1 ký tự nữa"` và vô hiệu hóa nút `"Nộp bài & Chấm AI"`. Gọi API trực tiếp trả `422` (`"Bài viết quá ngắn. Vui lòng viết ít nhất 20 ký tự."`). | Kiểm tra thêm case rỗng (422) & > 10.000 ký tự (422). |
| **WRT-02** | P1 | Writing | Nộp bài viết khi chưa cấu hình AI key | `GEMINI_API_KEY` trống trên server; bài viết ≥ 20 ký tự | API trả `503` (`"Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên."`), không tạo attempt và không trừ tim. | Kiểm tra Bug #3 trên UI. |
| **WRT-03** | P0 | Writing | Nộp bài viết hợp lệ có AI key thật | Bài viết đạt chất lượng tốt theo `rubric` | API `200`, `score` 0–100, `ai_feedback` có đủ `summary`, `strengths`, `improvements`. Nếu `>= 70`: `passed=true`, cộng XP & mở khóa bài sau. | Kiểm tra dữ liệu lưu trong `user_lesson_attempts`. |
| **VID-01** | P1 | Video | Điều kiện mở nút hoàn thành trên Video player | Mở bài `video` tại `/courses/tu-duy-phan-bien/learn` | Trước 90% thời lượng video: nút `"Đã xem & Hoàn thành"` bị khóa. Tua/xem qua 90% hoặc hết video: nút được mở. | |
| **VID-02** | P0 | Video | Nộp hoàn thành bài Video (`type = 'video'`) | Xem ≥ 90% và bấm `"Đã xem & Hoàn thành"` | **Kỳ vọng nghiệp vụ:** `passed = true`, cộng `+15 XP`, mở khóa video 2.<br>**Thực tế hiện tại (Bug #1):** API trả `score = 0, passed = false`, trừ 1 tim, không mở khóa bài tiếp. | Đánh dấu **FAIL / Blocker** và đính kèm bug report. |
| **GAMI-01** | P0 | Lives | Trừ tim liên tiếp về 0 và chặn nộp bài | Đánh trượt 5 lần (hoặc gọi `POST /lives/consume` 5 lần) | Lần thứ 5: `lives_count = 0`, `lives_refill_at = now + 24h`. Lần nộp bài thứ 6 bị chặn HTTP `422` (`errors.lives`). | |
| **GAMI-02** | P1 | Lives | Tự động hồi phục 5 tim sau 24 giờ | Chỉnh `lives_refill_at` về quá khứ rồi gọi `GET /learning/gamification` | API trả `lives_count = 5`, `lives_refill_at = null`, cho phép nộp bài trở lại. | |
| **GAMI-03** | P1 | XP & Streak | Thưởng Milestone cuối chặng & Hệ số nhân XP | `milestone_bonus_enabled = true` ở bài cuối chặng; `xp_multiplier = 2.00` | `milestone_bonus = 10`; `xp_earned = round((baseXp + xpBonus + 10) * 2.00)`; `GET /streak` ghi nhận `completed_today = true`, `current_streak >= 1`. | |
| **GAMI-04** | P1 | Leaderboard | Bảng xếp hạng tuần và thứ hạng cá nhân | Nhiều user có `xp_earned` khác nhau trong tuần; mở `/achievements` & `GET /leaderboard` | `rankings` sắp xếp giảm dần theo `xp_this_week` (tối đa 20), `user_rank` khớp vị trí thực tế, tính đúng `promotion_limit` và `relegation_start`. | |
| **HIST-01** | P2 | History | Xem lịch sử các lần nộp bài của một bài học | Nộp bài nhiều lần rồi gọi `GET /learning/lessons/{id}/attempts` | API `200` trả danh sách theo thứ tự `attempt_number` giảm dần, chỉ chứa dữ liệu của user đang đăng nhập. | |

---

## 7. Hướng dẫn chuẩn bị môi trường test và quy tắc PASS/FAIL

1. **Chuẩn bị dữ liệu CSDL để test đầy đủ cả 2 khóa học (`tu-duy-phan-bien` và `ky-nang-mem`):**
   - Trong `backend/.env`, đảm bảo `APP_ENV=local` (không phải `testing`) trước khi chạy `php artisan migrate:fresh --seed` để migration video *Tư duy phản biện* được nạp cùng `LearningPathSeeder` (*Kỹ năng mềm* 7 chặng).
   - Muốn test bài `writing` với AI thật (`AnswerGrader`), cần cấu hình `GEMINI_API_KEY` hợp lệ trong `backend/.env`.
2. **Quy tắc kết luận PASS / FAIL:**
   - Một ca kiểm thử chỉ được đánh dấu **PASS** khi đồng thời thỏa mãn **HTTP Status**, **JSON Response Schema/Message** và **Hiển thị thực tế trên giao diện**.
   - Với các ca liên quan đến **Bug #1–#5** đã liệt kê ở Mục 5, Tester thực hiện chạy test, chụp ảnh màn hình + bản ghi Network (`Request/Response`) làm bằng chứng và đánh dấu **FAIL** kèm mã lỗi tương ứng để đội Dev xử lý trước khi nghiệm thu Release.
