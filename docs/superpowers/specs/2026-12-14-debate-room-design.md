# Kế hoạch Thiết kế Chức năng Phòng Phản Biện (Debate Room - v4)

Phiên bản v4 này bổ sung các quy chuẩn nghiệp vụ thi đấu phản biện thực tế (**Prep Time**, **đảo thứ tự lượt Kết luận công bằng**, **Moderation/Report**, **Pause Timer khi Reconnect**) và xác thực chính xác chi tiết kỹ thuật của từng công nghệ sử dụng trên VPS.

---

## 1. Kiến trúc Công nghệ & Điểm kiểm soát Kỹ thuật

| Thành phần | Công nghệ chọn | Vai trò | Lưu ý kỹ thuật quan trọng |
| :--- | :--- | :--- | :--- |
| **Signaling & Matchmaking** | **Laravel Reverb + Redis** | Kênh WS cho Matchmaking, Ready Check, Turn Timer, thông báo kết quả | Cần cài mới `laravel/reverb` vào `backend/composer.json` và chạy Supervisor + Nginx WSS proxy trên VPS. |
| **PvP Voice Call** | **LiveKit Server + Server SDK + Coturn** | WebRTC SFU đầy đủ: cấp room token, khóa/mở quyền phát mic (`canPublish`) cứng theo lượt từ server, hỗ trợ mở rộng khán giả (`canSubscribe`) hoặc Egress sau này | Cần mở port UDP trên VPS (`7881`, `50000-60000` / TURN `3478`) và cấu hình SSL `wss://`. |
| **Ghi âm chấm điểm PvP** | **Browser `MediaRecorder`** | Ghi âm riêng từng lượt nói (`audio/webm;codecs=opus`) và upload lên API | Giữ `MediaStream` mở liên tục (chỉ toggle `track.enabled`) hoặc dùng `stream.clone()` để tránh mất 0.5s đầu câu trên Safari/Android; upload lượt cuối kèm xử lý chờ hoàn tất trước khi rời phòng. |
| **AI Voice Realtime (PvE)** | **Gemini Live API (Ephemeral Token)** | Hội thoại giọng nói hai chiều độ trễ thấp (`16kHz` PCM vào / `24kHz` PCM ra) | Backend gọi REST `POST /v1alpha/auth_tokens` (với `liveConnectConstraints` khóa chặt `model`, `uses: 1`, `systemInstruction`); Frontend nối thẳng `wss://.../v1alpha...BidiGenerateContentConstrained`. |
| **AI Trọng tài** | **`laravel/ai` (`Gemini Multimodal`)** | Chấm điểm 4 tiêu chí + Zero-Speech + Preflight guardrail | Chạy bất đồng bộ qua `JudgeDebateMatchJob` (`QUEUE_CONNECTION=redis` trên VPS, `sync` khi Pest test). |
| **Type Safety FE/BE** | **`dedoc/scramble` + `openapi-typescript`** | Đồng bộ schema API giữa Laravel và React | Sau khi hoàn thiện Controller/Data, chạy `npm run api:sync` tại `frontend/`. |

> **Ghi chú về Gemini Live API (`v1alpha`)**: Vì endpoint Ephemeral Token đang ở `v1alpha`, mọi thông số model (`GEMINI_LIVE_MODEL`) và URL phải đưa vào `config/ai.php` / `.env` để dễ nâng cấp khi Google chuyển GA (`v1beta`/`v1`), kèm fallback chuyển sang ghi âm theo lượt nếu thiết bị không hỗ trợ `AudioWorklet`.

---

## 2. Quy trình Nghiệp vụ Chuẩn Thi đấu Phản Biện

### A. Chế độ Đấu với Người (PvP Rank)

```mermaid
stateDiagram-v2
    [*] --> Searching: Test Mic OK & Total XP >= Bet
    Searching --> ReadyCheck: Ghép cặp (Cược + Rank)
    ReadyCheck --> Searching: 1 bên từ chối / Quá 15s (Chưa trừ XP)
    ReadyCheck --> PrepTime: Cả 2 Sẵn sàng -> Khóa XP + Giao Chủ đề & Phe
    PrepTime --> InProgress: Hết 30s chuẩn bị (hoặc cả 2 bấm Sẵn sàng)
    InProgress --> Judging: Hoàn thành 6 lượt (hoặc 1 bên bỏ cuộc)
    Judging --> Completed: AI Trọng tài chấm xong -> Tất toán XP
    Judging --> Cancelled: AI lỗi quá số lần retry -> Hoàn 100% XP
```

1. **Pre-check & Tìm trận**:
   - Mức cược XP cố định: `20`, `50`, `100`, `250`, `500 XP`.
   - Ghép trận theo `(bet_xp, tournament_tier)`: `0–15s` khớp đúng tier, `15–35s` nới `tier ± 1`, `> 45s` gợi ý chuyển sang luyện AI.
2. **Ready Check (15 giây)**:
   - Chỉ sau khi cả 2 xác nhận Sẵn sàng mới kiểm tra lại `total_xp >= bet_xp` và khóa cược (`stake_lock`) trong `DB::transaction() + lockForUpdate()`.
3. **Giai đoạn Chuẩn bị — Prep Time (`30 giây`)** *(Bổ sung chuẩn nghiệp vụ Debate)*:
   - Ngay khi khóa cược và công bố **Chủ đề ngẫu nhiên + Phe (Ủng hộ / Phản đối)**, cả 2 có **30 giây chuẩn bị dàn ý** (mic chưa mở). Nếu cả 2 bấm *Bắt đầu ngay*, có thể rút ngắn Prep Time để vào Lượt 1.
4. **Cấu trúc 6 Lượt Cân bằng Công bằng** *(Đảo thứ tự lượt Kết luận tránh lợi thế nói sau)*:
   - **Lượt 1 — Mở bài (Ủng hộ / Pro)**: `60s`
   - **Lượt 2 — Mở bài (Phản đối / Con)**: `60s`
   - **Lượt 3 — Phản biện (Phản đối / Con)**: `60s` *(Con đáp trả ngay sau Mở bài)*
   - **Lượt 4 — Phản biện (Ủng hộ / Pro)**: `60s`
   - **Lượt 5 — Kết luận (Phản đối / Con)**: `45s`
   - **Lượt 6 — Kết luận (Ủng hộ / Pro)**: `45s` *(Pro mở đầu và chốt hạ, Con dẫn dắt pha phản biện)*
5. **Xử lý Mất kết nối giữa trận (Reconnect)**:
   - Khi một bên rớt mạng, đồng hồ lượt nói **tạm dừng tối đa 30–45 giây/trận** để chờ kết nối lại.
   - Quá hạn không quay lại → xử thua (`forfeited`). **Ngoại lệ công bằng**: Nếu người ở lại chưa nói được lượt nào hợp lệ (vi phạm `ZERO-SPEECH`), trận chỉ xử **Hòa / Hoàn cược**, tránh trường hợp người im lặng thắng oan khi đối thủ rớt mạng.
6. **Chờ AI Chấm điểm & Lưu Lịch sử**:
   - Giao diện hiển thị màn hình *"AI Trọng tài đang phân tích..."* (kèm Reverb push + polling fallback). Người chơi có thể rời màn hình và xem lại kết quả, transcript, audio từng lượt trong **Lịch sử Phản biện** (audio lưu tối đa 30 ngày rồi dọn tự động bằng Scheduled Command).

### B. Chế độ Đấu với AI (Hội thoại Tự nhiên Realtime)
1. **Thiết lập**: Người chơi tự chọn Chủ đề (hoặc ngẫu nhiên), chọn Phe (`pro`/`con`), chọn Phong cách AI (*Thân thiện*, *Sắc bén*, *Áp lực cao*).
2. **Nhịp dẫn dắt trong Hội thoại (`4 phút`)**:
   - System Prompt ràng buộc AI: mở lời bằng 1 câu dẫn ngắn (`~10s`) mời người chơi phát biểu trước; mỗi lượt phản hồi của AI giữ ngắn gọn (`20–35s`) để ưu tiên thời lượng cho học viên; nếu người chơi im lặng `> 8s`, AI chủ động đặt câu hỏi gợi mở.
3. **Dọn dẹp phiên treo**:
   - Scheduled Command mỗi 5 phút tự đóng các phiên AI `in_progress` quá hạn (`max_duration + 2 phút`) để không khóa trạng thái active của user nếu họ tắt tab đột ngột.

---

## 3. Kinh tế XP, Trọng tài AI & Kiểm duyệt Nội dung

1. **`DebateXpService` (Tách biệt `GamificationService::awardXp`)**:
   - Thao tác trực tiếp trên `UserGamification.total_xp` (`>= 0`, `lockForUpdate()`).
   - **Không** nhân `xp_multiplier` và **không** cộng tiền thắng/hoàn cược PvP vào `UserDailyStreak.xp_earned` (tránh lạm phát XP & cày top giải đấu tuần).
   - **Anti Win-trading**: Tối đa **3 trận PvP tính thưởng/mất XP mỗi ngày** giữa cùng 1 cặp người chơi.
2. **Rubric AI Trọng tài (`DebateJudgeAgent`)**:
   - 4 tiêu chí × `0–25` điểm = `0–100` điểm (*Logic & Cấu trúc*, *Dẫn chứng*, *Phản bác*, *Diễn đạt & Ngữ điệu*).
   - Chênh lệch `>= 5` điểm → Thắng/Thua; chênh lệch `< 5` điểm → **Hòa** (hoàn 100% `bet_xp`).
   - Áp dụng `PreflightGuard` chống prompt injection nói qua mic + rule `ZERO-SPEECH`.
3. **Kiểm duyệt & Báo cáo (Moderation)**:
   - Nếu AI phát hiện ngôn từ công kích cá nhân, xúc phạm hoặc tục tĩu nghiêm trọng → trừ nặng `delivery_score` và gắn cờ cảnh báo.
   - Bổ sung nút **Báo cáo đối thủ (Report)** để lưu log xử lý cho Admin.
4. **Fallback An toàn**:
   - `JudgeDebateMatchJob` retry tối đa **2 lần**. Nếu lỗi vẫn xảy ra → hủy trận (`cancelled`), hoàn **100% `bet_xp`** (`refund`) cho cả 2 bên.

---

## 4. Chiến lược Tối ưu Chi phí (AI & Hạ tầng VPS)

Để hệ thống vận hành bền vững mà không bị đội chi phí API Gemini hay phải nâng cấp VPS quá lớn, áp dụng đồng bộ các nguyên tắc sau:

### A. Tối ưu Chi phí AI (Gemini Live API & Trọng tài)
1. **Chặn gửi khoảng lặng & Giới hạn phiên ở Đấu với AI (Gemini Live)**:
   - **Client-side VAD (Voice Activity Detection)**: Chỉ stream gói PCM `16kHz` lên WebSocket khi phát hiện có giọng nói thực tế (dựa vào `AnalyserNode` / ngưỡng năng lượng âm thanh), không gửi tiếng ồn nền hay khoảng lặng → giảm ~40–60% token audio đầu vào.
   - **Audio-only tuyệt đối**: Chỉ cấu hình `responseModalities: ["AUDIO"]`, không gửi video/image frames lên Live API.
   - **Khóa trần phiên & Quota ngày**: Khóa cứng `expireTime` của Ephemeral Token tối đa `4 phút`; giới hạn số lượt Đấu với AI miễn phí mỗi user/ngày (ví dụ `5 trận/ngày`, cấu hình qua `.env` + throttle API) để chống spam đốt token.
   - **Chấm điểm trận AI bằng Transcript + `GEMINI_CHEAPEST_MODEL`**: Trong phiên Live API, bật nhận transcript hai chiều (`inputAudioTranscription` / `outputAudioTranscription`). Cuối trận gửi transcript + metadata thời lượng cho `DebateJudgeAgent` chạy bằng `GEMINI_CHEAPEST_MODEL` (`gemini-3.1-flash-lite` trong `config/ai.php`) thay vì gửi lại nguyên file audio 4 phút.
2. **Tối ưu Chi phí AI Trọng tài PvP**:
   - **Bypass AI bằng Rule PHP thuần (0 đồng API)**: Nếu trận kết thúc sớm do bỏ cuộc ở lượt đầu hoặc cả 2 vi phạm `ZERO-SPEECH` (không có audio hợp lệ) → tất toán trực tiếp bằng logic PHP, không gọi Gemini.
   - **Gộp 1 Request Multimodal duy nhất**: Đính kèm tất cả các lượt audio hợp lệ vào **1 lần gọi** `DebateJudgeAgent` thay vì chấm lẻ 6 lượt riêng biệt (tránh lặp lại 6 lần system prompt & rubric).
   - **Tái sử dụng `#[CacheInstructions]`**: Dùng attribute `#[CacheInstructions]` của `laravel/ai` (giống `PresentationEvaluator`) cho prompt rubric để giảm chi phí input token lặp lại.
   - **Nén Audio chuẩn thoại**: Client ghi `audio/webm;codecs=opus` **Mono, 24–32 kbps** (mỗi lượt 60s chỉ ~180–240KB), đủ rõ cho AI nghe ngữ điệu mà nhẹ băng thông và xử lý nhanh.

### B. Tối ưu Chi phí Tài nguyên VPS (RAM, Băng thông, Ổ cứng)
1. **Tiết kiệm RAM nhờ không chạy LiveKit Egress**: Ghi âm theo lượt bằng `MediaRecorder` ở client giúp toàn bộ stack (`Laravel + MySQL + Redis + Reverb + LiveKit + Coturn`) chạy ổn định trên **1 VPS cấu hình vừa (4GB RAM / 2 vCPU)** mà không cần thuê thêm RAM cho container Egress/Chromium.
2. **Tiết kiệm Băng thông LiveKit & Coturn**:
   - Khóa `canPublishSources: [microphone]` (Audio-only), bật **Opus DTX (Discontinuous Transmission)** + bitrate thoại `24–32 kbps` trong LiveKit để tự động ngừng truyền gói tin khi không có tiếng nói.
   - Cấu hình Coturn chỉ làm relay fallback cho kết nối bị chặn NAT đối xứng, ưu tiên kết nối ICE trực tiếp.
3. **Vòng đời Lưu trữ Audio (Storage Lifecycle)**:
   - Lưu trên `local` disk của VPS (chưa cần tốn phí S3 giai đoạn đầu).
   - Scheduled Command dọn file hàng đêm: **xóa file audio sau 7 ngày** đối với trận đã `completed` không có khiếu nại (chỉ giữ `transcript` và `ai_judgement_json` dạng text trong DB); trận có `report` giữ tối đa **30 ngày**.

---

## 5. Thiết kế Database (Tương thích SQLite Test & MySQL Prod)

- Dùng `uuid('id')->primary()` cho `debate_matches`, dùng `string` thay SQL `enum`.
- **6 bảng**: `debate_topics`, `debate_queue_tickets`, `debate_matches` (thêm `phase`, `prep_ends_at`, `pause_remaining_seconds`), `debate_participants`, `debate_turns`, `xp_transactions` (kèm `debate_reports` nếu tích hợp Report ngay).

---

## 6. Lộ trình Triển khai (6 Phases)

1. **Phase 1 — DB Core, Seeder & `DebateXpService`**: Migrations, Models, `DebateTopicSeeder`, `DebateXpService` + Pest tests (XP invariants, chống win-trading).
2. **Phase 2 — Matchmaking, Ready Check & Turn State Machine**: Laravel Reverb setup, `debate_queue_tickets` + `Cache::lock`, `PrepTime` & `AdvanceDebateTurnJob` idempotent, reconnect pause/timeout + Pest tests.
3. **Phase 3 — Voice PvP (LiveKit + Turn Audio Upload)**: LiveKit room/token API (`canPublish` theo lượt), Frontend LiveKit client + `MediaRecorder` giữ stream liên tục upload từng lượt.
4. **Phase 4 — AI Voice Realtime (Gemini Live API)**: Endpoint cấp `v1alpha/auth_tokens` (`EnsureAiConfigured`), Frontend `AudioWorklet` `16kHz`/`24kHz` + ghi âm/transcript & Scheduled cleanup phiên treo.
5. **Phase 5 — AI Trọng tài (`DebateJudgeAgent`) & Moderation**: Agent chấm 4 tiêu chí + Zero-Speech + Preflight + Report + `JudgeDebateMatchJob` fallback hoàn XP.
6. **Phase 6 — Frontend UI, `api:sync` & Kiểm thử End-to-End**: `frontend/src/features/debate/`, cập nhật `frontend/src/router/index.tsx`, chạy `npm run api:sync`, `composer test` (Pest) và `npm test` (Vitest).
