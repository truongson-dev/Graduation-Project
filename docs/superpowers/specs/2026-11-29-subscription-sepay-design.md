# Hệ thống Gói đăng ký (Subscription) & Thanh toán SePay VietQR — Design Spec

**Date:** 2026-11-29  
**Status:** Draft for User Review  
**Scope:** Full-stack B2C Subscription, Dynamic Admin Plan & Entitlements Catalog, SePay VietQR + Webhook Reconciliation, Quota Enforcement, Student Billing UI, and Admin Billing Console (`Laravel 13 API` + `React 19 SPA`)

---

## 1. Tổng quan & Mục tiêu

SoftSkill AI cần một hệ thống **Subscription & Thanh toán hoàn chỉnh** cho mô hình **B2C cá nhân (tiền tệ VNĐ)** tích hợp **SePay Open Banking (VietQR hiển thị trực tiếp trong ứng dụng + Webhook biến động số dư)**, đáp ứng các yêu cầu nghiệp vụ cốt lõi:

1. **Danh mục gói & quyền lợi cấu hình động bởi Admin:** Admin thêm/sửa/xóa mềm/ẩn gói cước, cấu hình giá tháng/năm VNĐ, thời gian dùng thử, thời gian ân hạn (Grace Period), và gắn danh sách quyền lợi + hạn mức riêng cho từng gói thông qua **Feature Registry** chuẩn hóa.
2. **Kiểm soát quyền lợi & hạn mức tập trung (`EntitlementService`):** Áp dụng thực chất vào các phân hệ hiện có của SoftSkill AI (`GamificationService`, `LessonAttemptService`, `LearningPathController`, `LessonController`, `ChatController`, `FeedbackController`, `PresentationEvaluationController`, `EvaluatePresentationJob`).
3. **Vòng đời gói trả trước (Prepaid Lifecycle) chuẩn xác:** Hỗ trợ Dùng thử (`trialing` 1 lần/tài khoản), Mua mới (`new`), Gia hạn cộng dồn (`renewal`), Nâng cấp giữa kỳ có khấu trừ số dư ngày còn lại (`upgrade` với Proration theo số tiền thực trả), Đặt lịch hạ gói cuối kỳ (`downgrade_scheduled`), Hủy gia hạn / Khôi phục, Grace Period (`past_due`), và Mã giảm giá (`Coupon`).
4. **Đối soát SePay VietQR an toàn & Idempotent:** Xác thực chữ ký/API Key Webhook, chống trùng lặp giao dịch (`sepay_transaction_id`), khóa đồng thời (`DB::transaction` + `lockForUpdate()`), và xử lý đầy đủ ngoại lệ chuyển khoản thực tế (`underpaid`, `overpaid`, `expired_order`, `unmatched`, `manual_review`).

### 1.1 Quy ước kỹ thuật toàn cục (Global Constraints)
- **Tiền tệ:** Toàn bộ giá tiền và số tiền giao dịch lưu bằng **số nguyên VNĐ** (`unsignedBigInteger`), không dùng `float`/`decimal` gây sai số.
- **Múi giờ:** Mọi cột `timestamp` trong DB lưu **UTC** theo `config('app.timezone')`; mọi ranh giới reset quota ngày (`daily`) và tháng (`monthly`) sử dụng `config('app.learning_timezone', 'Asia/Ho_Chi_Minh')` để đồng bộ với [config/app.php](file:///d:/Android-APP/softskill/backend/config/app.php#L81-L92).
- **Tương thích đa CSDL (SQLite & MySQL):** Không dùng partial unique index (`WHERE ...`) vốn không chạy trên MySQL; sử dụng cột khóa `active_lock_key` + `UNIQUE(user_id, active_lock_key)` hoạt động đồng nhất trên cả SQLite và MySQL.
- **Strict Eloquent:** Tương thích `Model::shouldBeStrict(! app()->isProduction())` — luôn eager-load quan hệ trước khi serialize qua `JsonResource` (đặc biệt tại [UserResource.php](file:///d:/Android-APP/softskill/backend/app/Http/Resources/UserResource.php)).
- **Đồng bộ OpenAPI:** Tất cả endpoints mới tuân thủ Scramble OpenAPI (`composer api:export` $\rightarrow$ `npm run api:sync` ra `frontend/src/api/schema.ts`).

---

## 2. Kiến trúc tổng thể

```mermaid
flowchart LR
    FE["React 19 SPA (Billing, VietQR Modal, Admin Console)"] -->|Sanctum Stateful API| API["Laravel 13 API (/api/v1)"]
    SePay["SePay Open Banking"] -->|POST Webhook + Apikey / HMAC-SHA256| WH["SepayWebhookController"]

    API --> SubSvc["SubscriptionService (Lifecycle & Proration)"]
    API --> OrderSvc["BillingOrderService (Preview, Checkout & VietQR)"]
    API --> EntSvc["EntitlementService (Gate & Atomic Usage Counter)"]
    API --> AdminSvc["AdminPlan / Coupon / Reconcile Services"]

    WH --> Verifier["SepayWebhookVerifier"]
    Verifier --> Reconcile["SepayReconciliationService (Idempotent Ledger)"]
    Reconcile --> SubSvc

    EntSvc --> Gamify["GamificationService (Tim học tập)"]
    EntSvc --> AI["ChatController & PresentationEvaluation"]
    EntSvc --> Learn["LearningPath / Lesson & Export"]
```

---

## 3. Thiết kế Cơ sở dữ liệu (Database Schema)

### 3.1 Danh mục Gói & Quyền lợi (Admin-Configurable Catalog)

#### Bảng `subscription_plans`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `code` | `string(64)` | Unique (vd: `free`, `plus`, `pro`). Không cho sửa `code` của gói `is_default_free = true` |
| `name` | `string(120)` | Tên hiển thị (vd: `Miễn phí`, `Plus`, `Pro`) |
| `tagline` | `string(255)` nullable | Mô tả ngắn trên pricing card |
| `description` | `text` nullable | Mô tả chi tiết |
| `tier_level` | `unsignedInteger` | Thứ bậc gói (`0` = Free, `10` = Plus, `20` = Pro...) để phân định Upgrade vs Downgrade |
| `is_default_free` | `boolean` | Default `false`. Hệ thống đảm bảo luôn có đúng 1 gói Free mặc định (`price_* = 0`), chặn xóa/ẩn |
| `is_active` | `boolean` | Default `true`. Gói `false` ẩn khỏi bảng giá mua mới, nhưng người đang dùng vẫn giữ snapshot đến hết chu kỳ |
| `is_featured` | `boolean` | Default `false`. Gắn badge "Phổ biến" |
| `price_monthly_vnd` | `unsignedBigInteger` | Giá theo tháng (VNĐ) |
| `price_yearly_vnd` | `unsignedBigInteger` | Giá theo năm (VNĐ) |
| `trial_days` | `unsignedInteger` | Default `0`. Số ngày dùng thử (0 = không có trial) |
| `grace_period_days` | `unsignedInteger` | Default `3`. Số ngày ân hạn `past_due` sau `ends_at` |
| `sort_order` | `unsignedInteger` | Default `0` |
| `metadata_json` | `json` nullable | Cấu hình màu badge, nhãn CTA tùy biến |
| `timestamps`, `softDeletes` | — | Soft delete bảo toàn tham chiếu từ `user_subscriptions` và `billing_orders` |

#### Bảng `subscription_features`
Catalog chuẩn hóa toàn bộ quyền lợi mà Admin có thể gắn vào từng gói.

| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `key` | `string(80)` | Unique. Với `enforcement_type = system`, khóa theo enum `App\Enums\SubscriptionFeatureKey` |
| `name` | `string(120)` | Tên tiếng Việt hiển thị cho Admin & người dùng |
| `description` | `string(255)` nullable | Giải thích ý nghĩa quyền lợi |
| `enforcement_type` | `string(24)` | `system` (code kiểm soát thật) \| `marketing` (quyền lợi hiển thị, Admin tự thêm/sửa/xóa) |
| `value_type` | `string(24)` | `boolean` \| `unlimited_int` (`-1` = không giới hạn, `0` = tắt, `> 0` = hạn mức số) |
| `unit_label` | `string(40)` nullable | Vd: `lượt/tháng`, `lượt/ngày`, `phút` |
| `reset_period` | `string(24)` | `none` \| `daily` \| `monthly` \| `billing_cycle` |
| `sort_order` | `unsignedInteger` | Default `0` |
| `is_active` | `boolean` | Default `true` |
| `timestamps` | — | — |

#### Bảng `plan_feature_values`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `plan_id` | `foreignId` | FK $\rightarrow$ `subscription_plans.id` (`cascadeOnDelete`) |
| `feature_id` | `foreignId` | FK $\rightarrow$ `subscription_features.id` (`cascadeOnDelete`) |
| `is_enabled` | `boolean` | Default `true` |
| `value_int` | `integer` nullable | Dùng cho `unlimited_int` (`-1` = Không giới hạn) |
| `display_label` | `string(160)` nullable | Chuỗi tùy chỉnh hiển thị trên pricing card (vd: `30 lượt chấm thuyết trình AI/tháng`) |
| `sort_order` | `unsignedInteger` | Default `0` |
| `timestamps` | — | `UNIQUE(plan_id, feature_id)` |

---

### 3.2 Thuê bao người dùng & Bộ đếm hạn mức (Subscriptions & Usage Counters)

#### Bảng `user_subscriptions`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `user_id` | `foreignId` | FK $\rightarrow$ `users.id` (`cascadeOnDelete`), index |
| `plan_id` | `foreignId` | FK $\rightarrow$ `subscription_plans.id` (`restrictOnDelete`) |
| `scheduled_plan_id` | `foreignId` nullable | FK $\rightarrow$ `subscription_plans.id` (`nullOnDelete`) — gói sẽ kích hoạt khi hết chu kỳ hiện tại |
| `scheduled_billing_cycle` | `string(20)` nullable | `monthly` \| `yearly` |
| `billing_cycle` | `string(20)` | `trial` \| `monthly` \| `yearly` |
| `status` | `string(24)` | `trialing` \| `active` \| `past_due` \| `expired` \| `cancelled` |
| `active_lock_key` | `string(20)` nullable | Giá trị `'current'` khi `status` thuộc `['trialing', 'active', 'past_due']`, ngược lại `NULL` |
| `starts_at` | `timestamp` | UTC |
| `ends_at` | `timestamp` | UTC |
| `trial_ends_at` | `timestamp` nullable | UTC |
| `grace_ends_at` | `timestamp` nullable | UTC |
| `cancelled_at` | `timestamp` nullable | UTC |
| `auto_remind_renewal` | `boolean` | Default `true` |
| `last_reminded_threshold_days` | `unsignedSmallInteger` nullable | Lưu mốc đã gửi thông báo nhắc gia hạn (`3` hoặc `1`) tránh gửi trùng |
| `plan_snapshot_json` | `json` | Chụp cấu hình gói, `net_paid_vnd`, và map `entitlements` tại thời điểm kích hoạt/gia hạn |
| `granted_by_admin_id` | `foreignId` nullable | FK $\rightarrow$ `users.id` (`nullOnDelete`) |
| `grant_reason` | `string(255)` nullable | Lý do cấp/thu hồi thủ công |
| `timestamps` | — | **`UNIQUE(user_id, active_lock_key)`**, index `(status, ends_at)` |

> **Quy ước gói Free:** Khi user không có bản ghi `user_subscriptions` nào ở trạng thái hiệu lực (`trialing`, `active`, `past_due` trong hạn grace, hoặc `cancelled` nhưng `ends_at > now()`), hệ thống trả về gói `is_default_free = true` qua `EntitlementService`. Không tạo bản ghi `user_subscriptions` cho trạng thái Free mặc định.

#### Bảng `subscription_usage_counters`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `user_id` | `foreignId` | FK $\rightarrow$ `users.id` (`cascadeOnDelete`) |
| `feature_key` | `string(80)` | Khóa từ `SubscriptionFeatureKey` |
| `period_key` | `string(32)` | `YYYY-MM-DD` (daily), `YYYY-MM` (monthly), `sub:{id}` (billing_cycle) theo `Asia/Ho_Chi_Minh` |
| `used_count` | `unsignedInteger` | Default `0` |
| `bonus_count` | `unsignedInteger` | Default `0` (Admin có thể cộng thêm lượt thưởng cho học viên) |
| `timestamps` | — | **`UNIQUE(user_id, feature_key, period_key)`** |

---

### 3.3 Khuyến mãi, Đơn thanh toán, Webhook SePay & Audit Log

#### Bảng `subscription_coupons`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `code` | `string(40)` | Unique uppercase (`A-Z0-9_-`) |
| `name` | `string(120)` | Tên chiến dịch |
| `discount_type` | `string(20)` | `percent` \| `fixed_vnd` |
| `discount_value` | `unsignedBigInteger` | Phần trăm (`1..100`) hoặc số tiền VNĐ |
| `max_discount_vnd` | `unsignedBigInteger` nullable | Trần giảm giá tối đa nếu `discount_type = percent` |
| `min_order_vnd` | `unsignedBigInteger` | Default `0` |
| `applicable_plan_ids` | `json` nullable | `null` = áp dụng tất cả gói trả phí |
| `applicable_cycles` | `json` nullable | `null` = cả `monthly` và `yearly` |
| `max_redemptions` | `unsignedInteger` nullable | Tổng lượt dùng toàn hệ thống (`null` = không giới hạn) |
| `max_per_user` | `unsignedInteger` | Default `1` |
| `redemptions_count` | `unsignedInteger` | Default `0` |
| `starts_at` | `timestamp` nullable | UTC |
| `expires_at` | `timestamp` nullable | UTC |
| `is_active` | `boolean` | Default `true` |
| `timestamps`, `softDeletes` | — | — |

#### Bảng `billing_orders`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `order_code` | `string(24)` | Unique, chỉ chứa `[A-Z0-9]` (vd: `SS261129K9P4`) |
| `user_id` | `foreignId` | FK $\rightarrow$ `users.id` (`cascadeOnDelete`), index |
| `plan_id` | `foreignId` | FK $\rightarrow$ `subscription_plans.id` (`restrictOnDelete`) |
| `subscription_id` | `foreignId` nullable | FK $\rightarrow$ `user_subscriptions.id` (`nullOnDelete`) |
| `coupon_id` | `foreignId` nullable | FK $\rightarrow$ `subscription_coupons.id` (`nullOnDelete`) |
| `order_type` | `string(24)` | `new` \| `renewal` \| `upgrade` \| `downgrade_scheduled` |
| `billing_cycle` | `string(20)` | `monthly` \| `yearly` |
| `list_amount_vnd` | `unsignedBigInteger` | Giá niêm yết của chu kỳ tại thời điểm tạo đơn |
| `proration_credit_vnd` | `unsignedBigInteger` | Default `0`. Tiền khấu trừ ngày còn lại khi nâng cấp |
| `discount_amount_vnd` | `unsignedBigInteger` | Default `0`. Tiền giảm từ coupon |
| `final_amount_vnd` | `unsignedBigInteger` | Số tiền thực phải thanh toán |
| `paid_amount_vnd` | `unsignedBigInteger` | Default `0`. Tổng tiền thực nhận từ SePay/Admin |
| `status` | `string(24)` | `pending` \| `paid` \| `underpaid` \| `overpaid` \| `expired` \| `cancelled` \| `manual_review` \| `refunded` |
| `payment_method` | `string(24)` | `sepay_vietqr` \| `admin_manual` \| `proration_covered` |
| `qr_url` | `text` nullable | URL ảnh VietQR đã sinh |
| `bank_account_snapshot` | `json` nullable | Snapshot `bank_code`, `account_number`, `account_name` |
| `plan_snapshot_json` | `json` | Snapshot gói + entitlements tại lúc tạo đơn |
| `expires_at` | `timestamp` nullable | Hết hạn thanh toán QR (UTC) |
| `paid_at` | `timestamp` nullable | UTC |
| `resolved_by_admin_id` | `foreignId` nullable | FK $\rightarrow$ `users.id` (`nullOnDelete`) |
| `resolution_note` | `text` nullable | Ghi chú xử lý đối soát |
| `timestamps` | — | Index `(user_id, status)`, `(status, expires_at)` |

#### Bảng `coupon_redemptions`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `coupon_id` | `foreignId` | FK $\rightarrow$ `subscription_coupons.id` (`cascadeOnDelete`) |
| `user_id` | `foreignId` | FK $\rightarrow$ `users.id` (`cascadeOnDelete`) |
| `order_id` | `foreignId` | FK $\rightarrow$ `billing_orders.id` (`cascadeOnDelete`), unique |
| `status` | `string(20)` | `reserved` \| `applied` \| `released` |
| `discount_amount_vnd` | `unsignedBigInteger` | Số tiền giảm đã khóa theo đơn |
| `timestamps` | — | Index `(coupon_id, user_id, status)` |

#### Bảng `sepay_webhook_events`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `sepay_transaction_id` | `unsignedBigInteger` | **Unique** — ánh xạ trường `id` từ SePay payload |
| `gateway` | `string(64)` | Tên ngân hàng (vd: `Vietcombank`, `MBBank`) |
| `account_number` | `string(64)` | Số tài khoản nhận |
| `sub_account` | `string(64)` nullable | Tài khoản ảo VA nếu có |
| `code` | `string(64)` nullable | Mã thanh toán SePay tách sẵn |
| `content` | `text` | Nội dung chuyển khoản đầy đủ |
| `transfer_type` | `string(16)` | `in` \| `out` |
| `transfer_amount` | `unsignedBigInteger` | Số tiền biến động |
| `reference_code` | `string(100)` nullable | Mã tham chiếu ngân hàng (FT...) |
| `transaction_date` | `string(64)` | Thời gian giao dịch từ SePay |
| `raw_payload` | `json` | Nguyên bản JSON Webhook |
| `matched_order_id` | `foreignId` nullable | FK $\rightarrow$ `billing_orders.id` (`nullOnDelete`) |
| `processing_status` | `string(32)` | `received` \| `processed` \| `ignored_outflow` \| `unmatched` \| `amount_mismatch` \| `expired_order` \| `duplicate` \| `failed` |
| `error_message` | `text` nullable | Chi tiết lỗi hoặc lý do đối soát |
| `processed_at` | `timestamp` nullable | UTC |
| `timestamps` | — | Index `(processing_status, created_at)` |

#### Bảng `subscription_events`
| Cột | Kiểu | Ràng buộc & Ghi chú |
|---|---|---|
| `id` | `bigIncrements` | PK |
| `user_id` | `foreignId` | FK $\rightarrow$ `users.id` (`cascadeOnDelete`) |
| `subscription_id` | `foreignId` nullable | FK $\rightarrow$ `user_subscriptions.id` (`nullOnDelete`) |
| `order_id` | `foreignId` nullable | FK $\rightarrow$ `billing_orders.id` (`nullOnDelete`) |
| `actor_user_id` | `foreignId` nullable | FK $\rightarrow$ `users.id` (`nullOnDelete`) |
| `event_type` | `string(40)` | `trial_started`, `activated`, `renewed`, `upgraded`, `downgrade_scheduled`, `downgrade_applied`, `cancelled`, `resumed`, `past_due`, `expired`, `admin_granted`, `admin_revoked`, `admin_reconciled`, `bonus_quota_granted` |
| `payload_json` | `json` nullable | Metadata chi tiết (gói cũ/mới, số tiền, lý do) |
| `created_at` | `timestamp` | Index `(user_id, created_at)` |

### 3.4 Mở rộng bảng hiện có
- `users`: thêm `has_used_trial` (`boolean default false`).
- `learning_paths`: thêm `is_premium` (`boolean default false`).
- `lessons`: thêm `is_premium` (`boolean default false`) để Admin có thể khóa ở cấp lộ trình hoặc bài học nâng cao.
- `presentation_sessions`: thêm `quota_period_key` (`string(32) nullable`) và `quota_refunded_at` (`timestamp nullable`) để `EvaluatePresentationJob::failed()` tự hoàn lại tối đa 1 lượt nếu AI provider lỗi hệ thống mà không bị hoàn lặp khi Admin bấm `retry`.

---

## 4. Vòng đời gói, Proration, Coupon & Kiểm soát quyền lợi

### 4.1 Sơ đồ trạng thái `user_subscriptions`

```mermaid
stateDiagram-v2
    [*] --> trialing : Kích hoạt Trial (1 lần/user)
    [*] --> active : Thanh toán VietQR / Admin cấp

    trialing --> active : Thanh toán gói trả phí
    trialing --> cancelled : User hủy trước khi hết Trial
    trialing --> expired : Hết trial_ends_at

    active --> active : Gia hạn cộng dồn (cùng gói)
    active --> past_due : Quá ends_at (trong grace_period_days)
    active --> cancelled : User tắt gia hạn / hạ về Free cuối kỳ
    active --> expired : Nâng cấp (đóng chu kỳ cũ) / Admin thu hồi

    past_due --> active : Gia hạn thành công trong Grace Period
    past_due --> expired : Hết grace_ends_at

    cancelled --> active : User khôi phục hoặc gia hạn trước ends_at
    cancelled --> expired : Quá ends_at (kích hoạt scheduled_plan_id nếu có)
```

> **Lưu ý quan trọng về trạng thái `cancelled`:** Khi user bấm hủy gói giữa chu kỳ, quyền lợi đã trả tiền **vẫn còn hiệu lực đến `ends_at`** (`active_lock_key` giữ giá trị `'current'`). Nếu user nâng cấp hoặc gia hạn lại trước `ends_at`, bản ghi chuyển về `active` và xóa `cancelled_at`.

### 4.2 Quy tắc chuyển đổi gói & Công thức tính tiền

1. **Dùng thử (`trialing`):**
   - Hợp lệ khi: `! $user->has_used_trial`, gói có `trial_days > 0`, `is_active = true`, và user không có `user_subscriptions` hiệu lực (`active_lock_key = 'current'`).
   - Thực hiện trong `DB::transaction` với `User::whereKey($user->id)->lockForUpdate()`: đặt `has_used_trial = true`, tạo `user_subscriptions` (`status = trialing`, `starts_at = now()`, `trial_ends_at = now()->addDays($plan->trial_days)`, `ends_at = trial_ends_at`, `plan_snapshot_json.net_paid_vnd = 0`).

2. **Mua mới (`new`):**
   - Áp dụng khi user đang ở gói Free mặc định.
   - `starts_at = now()`, `ends_at = addMonthNoOverflow()` (monthly) hoặc `addYearNoOverflow()` (yearly).

3. **Gia hạn cộng dồn (`renewal`):**
   - Áp dụng khi `targetPlan.id === currentSubscription.plan_id` (trừ trường hợp từ `trialing` chuyển sang trả phí thì tính từ `now()`).
   - Nếu `status === active` hoặc `cancelled` (còn hạn `ends_at > now()`): `new_ends_at = current.ends_at + chu_kỳ_mới`, xóa `cancelled_at` & `scheduled_plan_id`, đặt `status = active`. Để công thức Proration cho các lần nâng cấp sau luôn chính xác tuyệt đối, tính phần giá trị còn lại của chu kỳ cũ $R_1 = \lfloor \text{net\_paid\_vnd} \times \frac{\text{ends\_at} - \text{now}}{\text{ends\_at} - \text{starts\_at}} \rfloor$, đặt lại `starts_at = now()` và `plan_snapshot_json.net_paid_vnd = R_1 + \text{order.final\_amount\_vnd}`.
   - Nếu `status === past_due` (`ends_at <= now()`): `starts_at = now()`, `ends_at = now() + chu_kỳ_mới`, `status = active`, `plan_snapshot_json.net_paid_vnd = order.final_amount_vnd`.

4. **Nâng cấp giữa kỳ có Proration (`upgrade`):**
   - Áp dụng khi `targetPlan.tier_level > currentPlan.tier_level`, hoặc `targetPlan.id === currentPlan.id && current.billing_cycle === 'monthly' && targetCycle === 'yearly'`.
   - Nếu đang `trialing` hoặc gói được Admin cấp (`net_paid_vnd = 0`): `proration_credit_vnd = 0`.
   - Nếu đang `active`/`cancelled` (còn hạn và `net_paid_vnd > 0`):
     $$\text{total\_seconds} = \max(1,\; \text{ends\_at} - \text{starts\_at})$$
     $$\text{remaining\_seconds} = \max(0,\; \text{ends\_at} - \text{now})$$
     $$\text{raw\_credit} = \left\lfloor \text{net\_paid\_vnd} \times \frac{\text{remaining\_seconds}}{\text{total\_seconds}} \right\rfloor$$
     $$\text{after\_discount} = \max(0,\; \text{list\_amount\_vnd} - \text{discount\_amount\_vnd})$$
     $$\text{proration\_credit\_vnd} = \min(\text{raw\_credit},\; \text{after\_discount})$$
     $$\text{final\_amount\_vnd} = \max(0,\; \text{after\_discount} - \text{proration\_credit\_vnd})$$
   - **Ngưỡng thanh toán tối thiểu ngân hàng (`2.000đ`):** Nếu `final_amount_vnd < 2000` (bao gồm `0đ`), hệ thống làm tròn về `0đ` và kích hoạt nâng cấp ngay lập tức bằng `payment_method = 'proration_covered'` mà không cần tạo mã QR.
   - Khi kích hoạt gói nâng cấp: khóa bản ghi cũ (`status = expired`, `active_lock_key = null`, `ends_at = now()`), tạo bản ghi mới (`status = active`, `starts_at = now()`, `ends_at = now() + chu_kỳ_mới`, `plan_snapshot_json.net_paid_vnd = after_discount` — phản ánh đầy đủ giá trị thực của chu kỳ mới sau coupon cho lần nâng cấp kế tiếp nếu có).

5. **Hạ gói cuối kỳ (`downgrade_scheduled`):**
   - Nếu hạ về gói Free (`is_default_free = true`): tương đương `POST /v1/subscriptions/cancel` (tắt gia hạn, xóa `scheduled_plan_id`, hết `ends_at` tự về Free).
   - Nếu hạ sang gói trả phí thấp hơn (`targetPlan.tier_level < currentPlan.tier_level`): tạo `BillingOrder` với `order_type = 'downgrade_scheduled'` (không tính proration, giữ nguyên chu kỳ hiện tại). Sau khi thanh toán thành công, gắn `scheduled_plan_id` & `scheduled_billing_cycle` lên `user_subscriptions` hiện hành. Khi `ends_at` kết thúc, scheduler đóng gói cũ và kích hoạt gói đã đặt lịch.
   - Chặn tạo thêm đơn `downgrade_scheduled` mới nếu `scheduled_plan_id` đã được đặt và thanh toán xong (hoặc cho phép hủy lịch trước).

6. **Mã giảm giá (`CouponService`):**
   - Kiểm tra đồng bộ trong `DB::transaction` + `lockForUpdate()` trên `subscription_coupons`:
     - `is_active = true`, `starts_at <= now <= expires_at`.
     - `max_redemptions === null || redemptions_count < max_redemptions`.
     - Đếm số `coupon_redemptions` của `user_id` có `status IN ('reserved', 'applied')` nhỏ hơn `max_per_user` (chống tạo nhiều đơn `pending` cùng lúc để vượt hạn mức per-user).
     - Kiểm tra `applicable_plan_ids`, `applicable_cycles`, `min_order_vnd <= list_amount_vnd`.
   - Tính giảm giá: `fixed_vnd` = `min(discount_value, list_amount_vnd)`; `percent` = `floor(list_amount_vnd * discount_value / 100)` rồi giới hạn bởi `max_discount_vnd` nếu có.
   - Khi tạo `BillingOrder` chờ QR: tạo `coupon_redemptions` trạng thái `reserved`. Khi thanh toán xong: chuyển `applied` và `increment('redemptions_count')`. Khi đơn `expired`/`cancelled`: chuyển `released`.

---

### 4.3 `EntitlementService` & Điểm tích hợp mã nguồn

#### Danh mục `App\Enums\SubscriptionFeatureKey` (`enforcement_type = 'system'`)
| Key | `value_type` | `reset_period` | Cơ chế thực thi trong SoftSkill AI |
|---|---|---|---|
| `unlimited_lives` | `boolean` | `none` | [GamificationService.php](file:///d:/Android-APP/softskill/backend/app/Services/Learning/GamificationService.php) (`consumeLife()`) & [LessonAttemptService.php](file:///d:/Android-APP/softskill/backend/app/Services/Learning/LessonAttemptService.php): bỏ qua check `lives_count <= 0` và không trừ tim; `GamificationController` trả thêm `unlimited_lives: bool` |
| `ai_presentation_monthly_limit` | `unlimited_int` | `monthly` | [PresentationEvaluationController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Ai/PresentationEvaluationController.php): kiểm tra & cộng counter `YYYY-MM` trước khi tạo `PresentationSession`; [EvaluatePresentationJob.php](file:///d:/Android-APP/softskill/backend/app/Jobs/EvaluatePresentationJob.php) hoàn 1 lượt trong `failed()` nếu `quota_refunded_at === null` (Admin `retry` không trừ lại quota) |
| `ai_presentation_max_minutes` | `unlimited_int` | `none` | `PresentationEvaluationController`: kiểm tra `$durationSeconds <= $limitMinutes * 60` (trừ khi `-1`, vẫn giữ trần cứng `MAX_DURATION_SECONDS = 10800`) |
| `ai_chat_daily_limit` | `unlimited_int` | `daily` | [ChatController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Ai/ChatController.php): kiểm tra & trừ counter `YYYY-MM-DD` **sau** `PreflightGuard::checkChat()` (không trừ oan nếu preflight từ chối câu hỏi ngoài phạm vi) và **trước** `streamSse()` |
| `ai_writing_monthly_limit` | `unlimited_int` | `monthly` | `LessonAttemptService::submit()` (chỉ khi `LessonType::Writing`) & [FeedbackController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Ai/FeedbackController.php) |
| `premium_learning_paths` | `boolean` | `none` | [LearningPathController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Learning/LearningPathController.php), [SectionController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Learning/SectionController.php), [LessonController.php](file:///d:/Android-APP/softskill/backend/app/Http/Controllers/Api/V1/Learning/LessonController.php), `LessonAttemptService`: `index` vẫn liệt kê kèm `is_premium` & `is_accessible`, còn `show`/`submit` chặn trả `403` nếu thiếu quyền |
| `priority_ai_queue` | `boolean` | `none` | `PresentationEvaluationController`: khi `true`, dispatch `EvaluatePresentationJob::dispatch($session)->onQueue('presentations-priority')` (mặc định là `'presentations'`) |
| `export_reports` | `boolean` | `none` | Bảo vệ endpoint mới `GET /v1/presentation/sessions/{id}/report` và nút xuất báo cáo PDF trên `PresentationReviewPage` (tái sử dụng `pdfExport.ts`) |

#### Cơ chế trừ Quota nguyên tử (`consumeQuota`)
```php
// Giả mã chuẩn cho EntitlementService::consumeQuota(User $user, SubscriptionFeatureKey $key)
DB::transaction(function () use ($user, $key) {
    $entitlement = $this->resolveFeatureValue($user, $key); // đọc từ plan_snapshot_json hoặc Free plan
    if ($entitlement->isDisabled()) {
        throw EntitlementException::required($key);
    }
    if ($entitlement->isUnlimited()) {
        return; // -1: không cần tăng counter hay vẫn ghi thống kê không chặn
    }
    $periodKey = $this->resolvePeriodKey($key->resetPeriod(), $subscriptionId);
    $counter = $this->lockOrCreateCounter($user->id, $key->value, $periodKey);
    $effectiveLimit = $entitlement->limit + $counter->bonus_count;
    if ($counter->used_count >= $effectiveLimit) {
        throw EntitlementException::quotaExceeded($key, $effectiveLimit, $counter->used_count, $this->nextResetAt($key->resetPeriod()));
    }
    $counter->increment('used_count');
});
```

#### Chuẩn JSON Error khi bị chặn (`HTTP 403`)
```json
{
  "message": "Bạn đã dùng hết 5 lượt đánh giá thuyết trình AI trong tháng này.",
  "code": "quota_exceeded",
  "feature_key": "ai_presentation_monthly_limit",
  "limit": 5,
  "used": 5,
  "resets_at": "2026-12-01T00:00:00+07:00"
}
```
*(Nếu tính năng bị khóa hoàn toàn theo gói, dùng `"code": "entitlement_required"` và `"limit": 0`).*

---

## 5. Tích hợp SePay VietQR & Đối soát Webhook

### 5.1 Cấu hình (`backend/config/sepay.php`)
- `SEPAY_BANK_CODE` (vd: `MBBank`, `Vietcombank`, `ACB`)
- `SEPAY_ACCOUNT_NUMBER` (STK hoặc VA đã liên kết trên `my.sepay.vn`)
- `SEPAY_ACCOUNT_NAME` (Tên chủ tài khoản hiển thị trên Checkout UI)
- `SEPAY_QR_BASE_URL` (mặc định `https://qr.sepay.vn/img`)
- `SEPAY_WEBHOOK_AUTH_MODE` (`api_key` | `hmac` | `both`)
- `SEPAY_WEBHOOK_API_KEY` (khớp header `Authorization: Apikey <token>`)
- `SEPAY_WEBHOOK_SECRET` (khóa bí mật cho `HMAC-SHA256`)
- `SEPAY_ORDER_PREFIX` (mặc định `SS`)
- `SEPAY_ORDER_TTL_MINUTES` (mặc định `15`)
- `SEPAY_SANDBOX_SIMULATION` (mặc định `false`; chỉ có tác dụng khi `! app()->isProduction()`)

### 5.2 Sinh đơn & Mã VietQR (`BillingOrderService`)
- `order_code`: Format `{PREFIX}{YYMMDD}{RANDOM_6_ALNUM}` (vd: `SS261129K9P4`), chỉ gồm chữ hoa & số `[A-Z0-9]` để tương thích mọi app ngân hàng Việt Nam.
- `qr_url`: `{SEPAY_QR_BASE_URL}?acc={account}&bank={bank}&amount={final_amount_vnd}&des={order_code}` (URL-encoded).
- **Anti-spam Pending Order:** Khi user tạo checkout cho `(plan_id, billing_cycle, coupon_id)`, nếu đang tồn tại đơn `pending` chưa hết hạn có cùng thông số và đúng `final_amount_vnd`, trả lại ngay đơn đó; nếu user chọn gói/chu kỳ/coupon khác, tự động hủy đơn `pending` cũ và giải phóng `coupon_redemptions` (`released`).

### 5.3 Pipeline xử lý Webhook (`SepayWebhookController` $\rightarrow$ `SepayReconciliationService`)

```mermaid
sequenceDiagram
    actor User as Học viên
    participant API as BillingOrderController
    participant DB as Database
    participant SePay as SePay Webhook
    participant WH as SepayWebhookController

    User->>API: POST /v1/billing/checkout
    API->>DB: Tính Proration + giữ chỗ Coupon + tạo BillingOrder (pending)
    API-->>User: order_code, final_amount_vnd, qr_url, expires_at

    loop Poll mỗi 3 giây
        User->>API: GET /v1/billing/orders/{orderCode}/status
    end

    User->>SePay: Quét VietQR & chuyển khoản
    SePay->>WH: POST /v1/webhooks/sepay
    WH->>WH: Xác thực API Key / HMAC-SHA256 (hash_equals)
    WH->>DB: Insert sepay_webhook_events (unique sepay_transaction_id)
    WH->>DB: DB::transaction + lockForUpdate(BillingOrder) -> cập nhật trạng thái & Subscription
    WH-->>SePay: HTTP 200 { success: true }
```

1. **Xác thực (`SepayWebhookVerifier`):** Kiểm tra `Authorization: Apikey <key>` và/hoặc HMAC signature bằng `hash_equals()`. Nếu sai trả `401`/`403`.
2. **Idempotency ngay khi nhận:** Ghi nhận payload vào `sepay_webhook_events` với khóa duy nhất `sepay_transaction_id` (lấy từ `$payload['id']`). Nếu `sepay_transaction_id` đã tồn tại và `processing_status` không phải `'failed'` (`processed`, `ignored_outflow`, `duplicate`, `unmatched`, `amount_mismatch`, `expired_order`), trả ngay `200 OK { "success": true, "duplicate": true }` để SePay không retry (SePay retry tối đa 7 lần theo chuỗi Fibonacci nếu không nhận `2xx`). Trường hợp bản ghi trước bị lỗi hệ thống (`failed`), cho phép khóa `lockForUpdate()` trên dòng event đó để thử đối soát lại an toàn.
3. **Lọc giao dịch:**
   - `transferType !== 'in'` $\rightarrow$ cập nhật `ignored_outflow`, trả `200 OK`.
   - `accountNumber` / `subAccount` không khớp `config('sepay.account_number')` (nếu có cấu hình) $\rightarrow$ ghi `failed` ("Sai tài khoản nhận"), trả `200 OK`.
4. **Trích xuất `order_code`:** Kiểm tra `$payload['code']` trước, sau đó match regex `/(?<![A-Z0-9]){PREFIX}[A-Z0-9]{8,14}(?![A-Z0-9])/i` trên `$payload['content']`. Nếu không tìm thấy $\rightarrow$ gắn `unmatched`, trả `200 OK` (để Admin tra cứu đối soát thủ công).
5. **Đối soát giao dịch trong `DB::transaction` + `lockForUpdate()` trên `BillingOrder`:**
   - **Đơn đã `paid` hoặc `overpaid`:** Gắn webhook `duplicate`, trả `200 OK`.
   - **Đơn đã `expired` hoặc `cancelled`:** Cộng `paid_amount_vnd += transferAmount`, chuyển đơn sang `manual_review`, gắn webhook `expired_order`, thông báo Admin xử lý.
   - **Chuyển thiếu (`paid_amount_vnd + transferAmount < final_amount_vnd`):** Cộng dồn `paid_amount_vnd`, đặt đơn `underpaid`, gắn webhook `amount_mismatch`, thông báo user số tiền còn thiếu (nếu user chuyển tiếp phần bù cùng `order_code`, tổng cộng dồn đạt `>= final_amount_vnd` sẽ tự động kích hoạt!).
   - **Chuyển đủ (`=== final_amount_vnd`):** Đặt `status = paid`, `paid_at = now()`, chốt coupon (`applied`), gọi `SubscriptionService::activateFromOrder($order)`, gắn webhook `processed`, gửi thông báo thành công.
   - **Chuyển dư (`> final_amount_vnd`):** Đặt `status = overpaid`, `paid_at = now()`, **vẫn kích hoạt gói ngay** để không chặn học viên, đồng thời gắn cờ lên hàng đợi Admin để hoàn phần dư hoặc cộng ngày thưởng.

---

## 6. Hợp đồng API (RESTful Endpoints)

Tất cả endpoint đăng ký tại [api.php](file:///d:/Android-APP/softskill/backend/routes/api.php) với prefix `/api/v1` và tên route `api.v1.*`.

### 6.1 Enrich `GET /api/v1/auth/me`
Bổ sung field `subscription` vào [UserResource.php](file:///d:/Android-APP/softskill/backend/app/Http/Resources/UserResource.php) (eager-load quan hệ `activeSubscription.plan` trong `MeController`, `LoginController`, `SocialiteExchangeController`):
```json
{
  "subscription": {
    "plan_code": "pro",
    "plan_name": "Pro",
    "tier_level": 20,
    "status": "active",
    "billing_cycle": "monthly",
    "is_trial": false,
    "ends_at": "2026-12-29T09:00:00+00:00",
    "cancelled_at": null,
    "entitlements": {
      "unlimited_lives": true,
      "ai_presentation_monthly_limit": -1,
      "ai_presentation_max_minutes": 60,
      "ai_chat_daily_limit": -1,
      "ai_writing_monthly_limit": -1,
      "premium_learning_paths": true,
      "priority_ai_queue": true,
      "export_reports": true
    }
  }
}
```

### 6.2 Endpoints Học viên & Thanh toán
- `GET /v1/subscription-plans` (Public hoặc auth-optional): Danh sách gói `is_active = true` kèm danh sách `features` sắp theo `sort_order`.
- Middleware `['auth:sanctum', 'active']`:
  - `GET /v1/subscriptions/current`: Gói hiện tại, thông tin `scheduled_plan`, `can_start_trial`, và mảng `quotas` (`feature_key`, `limit`, `bonus`, `used`, `remaining`, `resets_at`).
  - `POST /v1/subscriptions/trial` (body: `{ plan_id }`): Kích hoạt dùng thử.
  - `POST /v1/subscriptions/cancel`: Tắt nhắc gia hạn / hủy gia hạn cuối kỳ (kèm tùy chọn `cancel_scheduled_downgrade`).
  - `POST /v1/subscriptions/resume`: Khôi phục khi còn trước `ends_at`.
  - `POST /v1/billing/preview` (body: `{ plan_id, billing_cycle, coupon_code? }`, `throttle:coupon-preview`): Tính trước bảng kê `order_type`, `list_amount_vnd`, `proration_credit_vnd`, `discount_amount_vnd`, `final_amount_vnd`, chi tiết coupon hợp lệ hoặc lỗi validation coupon.
  - `POST /v1/billing/checkout` (body: `{ plan_id, billing_cycle, coupon_code? }`, `throttle:billing-checkout`): Tạo/tái sử dụng `BillingOrder` + trả về `order_code`, `qr_url`, `bank_info`, `expires_at` (hoặc kích hoạt ngay nếu `final_amount_vnd === 0`).
  - `GET /v1/billing/orders`: Lịch sử đơn thanh toán phân trang của học viên.
  - `GET /v1/billing/orders/{orderCode}/status`: Trả về `{ order_code, status, paid_amount_vnd, final_amount_vnd, paid_at, expires_at }`.
  - `POST /v1/billing/orders/{orderCode}/cancel`: Hủy đơn `pending` và giải phóng coupon.
  - `GET /v1/presentation/sessions/{id}/report`: Trả dữ liệu báo cáo phân tích phiên thuyết trình phục vụ xuất PDF (`export_reports` gate qua `EntitlementService`).

### 6.3 Webhook SePay
- `POST /v1/webhooks/sepay`: Middleware `[SepayWebhookVerifier::class, 'throttle:sepay-webhook']`.

### 6.4 Endpoints Quản trị (`/v1/admin/...`, middleware `['auth:sanctum', 'active', 'role:admin']`)
- **Quản lý Gói (`AdminSubscriptionPlanController`):**
  - `GET /admin/subscription-plans`, `POST /admin/subscription-plans`, `GET /admin/subscription-plans/{plan}`, `PUT /admin/subscription-plans/{plan}`, `DELETE /admin/subscription-plans/{plan}`, `PATCH /admin/subscription-plans/reorder`
  - `PUT /admin/subscription-plans/{plan}/features`: Cập nhật đồng bộ danh sách `plan_feature_values` (`feature_id`, `is_enabled`, `value_int`, `display_label`, `sort_order`).
- **Quản lý Quyền lợi (`AdminSubscriptionFeatureController`):**
  - `GET /admin/subscription-features`, `POST /admin/subscription-features`, `PUT /admin/subscription-features/{feature}`, `DELETE /admin/subscription-features/{feature}`
  - Quy tắc bảo vệ: không cho xóa/đổi `key`/`value_type`/`reset_period` đối với feature có `enforcement_type = system`.
- **Quản lý Khuyến mãi (`AdminCouponController`):**
  - `GET /admin/coupons`, `POST /admin/coupons`, `PUT /admin/coupons/{coupon}`, `DELETE /admin/coupons/{coupon}`.
- **Quản lý Thuê bao Học viên (`AdminSubscriptionController`):**
  - `GET /admin/subscriptions` (filter: `search`, `plan_id`, `status`, `expiring_in_days`).
  - `GET /admin/users/{user}/subscription`: Chi tiết gói, usage counters và lịch sử `subscription_events`.
  - `POST /admin/users/{user}/subscription/grant`: Cấp gói / cộng ngày / cộng `bonus_count` quota cho học viên (bắt buộc nhập `reason`).
  - `POST /admin/users/{user}/subscription/revoke`: Thu hồi gói ngay lập tức (bắt buộc nhập `reason`).
- **Đối soát & Doanh thu (`AdminBillingController`):**
  - `GET /admin/billing/summary`: Doanh thu tháng/tuần, MRR ước tính, số thuê bao active theo từng gói, số đơn/webhook cần đối soát.
  - `GET /admin/billing/orders`: Danh sách `BillingOrder` (filter: `status`, `order_code`, `user`, `date_range`).
  - `POST /admin/billing/orders/{order}/reconcile`: Hành động đối soát (`mark_paid_and_activate`, `mark_refunded`, `extend_or_close`, kèm `resolution_note`).
  - `GET /admin/billing/webhook-events`: Nhật ký webhook SePay (filter `processing_status`, `reference_code`).
  - `POST /admin/billing/webhook-events/{event}/match-order`: Gán thủ công giao dịch `unmatched` vào một `order_code` và chạy lại đối soát.
  - `POST /admin/billing/simulate-sepay`: Chỉ hoạt động khi `! app()->isProduction() && config('sepay.sandbox_simulation_enabled')`, gửi payload giả lập qua `SepayReconciliationService` phục vụ kiểm thử local.

---

## 7. Thiết kế Frontend (`React 19 + Tailwind CSS v4 + TanStack Query`)

### 7.1 Cấu trúc thư mục mới & cập nhật
- `frontend/src/features/subscription/`:
  - `api/`: `useSubscriptionPlans.ts`, `useCurrentSubscription.ts`, `useBillingCheckout.ts`, `useBillingOrders.ts` (đăng ký routes vào `endpoints` trong [client.ts](file:///d:/Android-APP/softskill/frontend/src/core/api/client.ts))
  - `types/`: TypeScript DTOs kế thừa từ `schema.ts`
  - `components/`:
    - `CurrentPlanBanner.tsx` (trạng thái gói, hạn dùng, hủy/khôi phục)
    - `UsageQuotaSummary.tsx` (progress bar hạn mức AI & trạng thái Tim vô hạn)
    - `DynamicPricingGrid.tsx` (bảng giá động VNĐ, toggle Tháng/Năm tự tính `% tiết kiệm`, CTA thông minh theo gói hiện tại)
    - `VietQRCheckoutModal.tsx` (áp dụng coupon, hiển thị bảng khấu trừ Proration, ảnh VietQR, nút Copy nhanh STK/Số tiền/Nội dung, đếm ngược, polling 3s, nút giả lập dev khi được phép)
    - `BillingHistoryTable.tsx` (lịch sử giao dịch + mở lại QR đơn `pending`)
    - `UpgradePromptDialog.tsx` (modal toàn cục khi vướng `403 quota_exceeded | entitlement_required`)
  - `pages/BillingPage.tsx` (route `/billing`, tái sử dụng trực tiếp trong tab `Gói dịch vụ` của [SettingsPage.tsx](file:///d:/Android-APP/softskill/frontend/src/features/profile/pages/SettingsPage.tsx))
- Cập nhật UI học viên hiện có:
  - [SettingsPage.tsx](file:///d:/Android-APP/softskill/frontend/src/features/profile/pages/SettingsPage.tsx): thay thế hoàn toàn 3 thẻ mockup USD (`Basic/Pro/Enterprise`) bằng `BillingDashboard` thật.
  - [StudentPageLayout.tsx](file:///d:/Android-APP/softskill/frontend/src/components/layout/StudentPageLayout.tsx): hiển thị badge gói hiện tại (vd: `PRO` / `Nâng cấp`) trong menu người dùng & sidebar.
  - `LearningPathPage` / `LessonPage` / `PracticeSetupPage` / `Coach`: hiển thị badge `PRO` trên lộ trình nâng cao, hiển thị số lượt AI còn lại / Tim vô hạn, bắt lỗi `403` mở `UpgradePromptDialog`.
- Mở rộng Admin Console (`frontend/src/features/admin/` & [AdminShell.tsx](file:///d:/Android-APP/softskill/frontend/src/features/admin/components/AdminShell.tsx)):
  - `pages/AdminPlansPage.tsx` (`/admin/subscriptions/plans`): CRUD gói, quản lý Catalog quyền lợi & Ma trận quyền lợi theo gói.
  - `pages/AdminSubscribersPage.tsx` (`/admin/subscriptions/subscribers`): Bảng thuê bao, modal Cấp gói/Bonus quota/Thu hồi & Drawer timeline.
  - `pages/AdminBillingPage.tsx` (`/admin/subscriptions/billing`): KPI & Biểu đồ doanh thu (`Recharts`), Bảng đơn hàng (tái sử dụng `core/utils/export/` xuất Excel/PDF), Tab Đối soát Webhook SePay, Tab Coupon CRUD.
  - `AdminCurriculumPage` & `LessonEditorModal`: bổ sung toggle `is_premium`.

---

## 8. Bảo mật, Scheduler & Chiến lược kiểm thử

### 8.1 Bảo mật & Ràng buộc toàn vẹn
- Không nhận giá tiền hoặc hạn dùng từ client; mọi phép tính diễn ra tại Backend.
- Dùng `lockForUpdate()` cho Trial (`users`), Coupon (`subscription_coupons`), Order (`billing_orders`), và Usage (`subscription_usage_counters`).
- Rate limits bổ sung trong [AppServiceProvider.php](file:///d:/Android-APP/softskill/backend/app/Providers/AppServiceProvider.php): `sepay-webhook` (120/phút), `billing-checkout` (15/phút theo `user_id`), `coupon-preview` (30/phút theo `user_id`).

### 8.2 Scheduler (`backend/routes/console.php`)
1. `subscriptions:expire-pending-orders` — mỗi 5 phút (`withoutOverlapping`): hết hạn các `BillingOrder` quá `expires_at` và chuyển `coupon_redemptions` về `released`.
2. `subscriptions:process-lifecycle` — mỗi 15 phút (`withoutOverlapping`): xử lý hết hạn `trialing`/`active` $\rightarrow$ `past_due` hoặc `expired`; kích hoạt `scheduled_plan_id` khi chu kỳ cũ kết thúc.
3. `subscriptions:send-renewal-reminders` — hàng ngày `09:00` (`Asia/Ho_Chi_Minh`): nhắc gia hạn trước 3 ngày và 1 ngày nếu `auto_remind_renewal = true` (ghi dấu `last_reminded_threshold_days` chống gửi lặp).

### 8.3 Chiến lược kiểm thử
- **Backend (Pest PHP):**
  - `SubscriptionLifecycleTest`: Trial 1 lần/user, New, Renewal cộng dồn, Upgrade Proration (kể cả khi chu kỳ cũ dùng coupon, và credit $\ge$ giá mới về `0đ`), Scheduled Downgrade, Cancel/Resume, Grace Period, Scheduler expiry.
  - `SepayWebhookReconciliationTest`: Sai API Key/HMAC (`401/403`), Duplicate `sepay_transaction_id` (`200` idempotent), Outflow ignored, Underpaid cộng dồn 2 lần, Overpaid kích hoạt + gắn cờ, Expired late transfer $\rightarrow$ `manual_review`, Unmatched + Admin manual match.
  - `EntitlementEnforcementTest`: `unlimited_lives` không trừ tim, AI Presentation monthly limit + hoàn lượt khi job fail, AI Chat daily limit reset `00:00 Asia/Ho_Chi_Minh`, `premium_learning_paths` trả `403` đúng payload.
  - `AdminSubscriptionApiTest`: Phân quyền `role:admin`, CRUD Plan + Feature Matrix, bảo vệ gói Free mặc định & system feature keys, Coupon CRUD, Manual Grant/Revoke & Reconcile.
  - Quality gates: `composer test`, `./vendor/bin/phpstan analyse`, `./vendor/bin/pint --test`, `php artisan scramble:export --path=api.json`.
- **Frontend (Vitest + Testing Library):**
  - Unit/Component tests cho `DynamicPricingGrid`, `VietQRCheckoutModal` (preview coupon, polling chuyển trạng thái), `UpgradePromptDialog`, `AdminPlansPage` và `AdminBillingPage`.
  - Quality gates: `npm run api:sync`, `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`.

---

## 9. Lộ trình phân rã triển khai (Implementation Phases)

Để dễ kiểm soát chất lượng và kiểm thử độc lập theo từng tầng, kế hoạch triển khai chi tiết sẽ chia thành 3 phase tuần tự:
1. **Phase 1 — Core Subscription Domain & Entitlements:** Migrations, Enums, Models, Seeders (`free`/`plus`/`pro` + `system` features), `SubscriptionService`, `EntitlementService`, tích hợp gate vào Learning/AI/Gamification, Scheduler commands, Pest tests.
2. **Phase 2 — SePay VietQR, Coupons & Admin Billing APIs:** `CouponService`, `BillingOrderService`, `SepayWebhookVerifier`, `SepayReconciliationService`, toàn bộ Student/Webhook/Admin API controllers, Scramble OpenAPI export, Pest tests.
3. **Phase 3 — Frontend Student Billing & Admin Console:** Đồng bộ `schema.ts`, `features/subscription/*`, cập nhật `SettingsPage` / `StudentPageLayout` / Learning & AI upgrade prompts, các trang Admin (`/admin/subscriptions/*` + `is_premium` curriculum), Vitest & build verification.
