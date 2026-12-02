# Kế hoạch Triển khai Tính năng Xuất file Excel (.xlsx) & PDF (.pdf) cho Toàn bộ Bảng

> **Dành cho agentic worker:** REQUIRED SUB-SKILL: Sử dụng TDD và hoàn thành từng task theo checklist (`- [ ]`).
> **Goal:** Tích hợp tính năng xuất file Excel (.xlsx) và PDF (.pdf) chuẩn Unicode tiếng Việt cho toàn bộ bảng trong ứng dụng SoftSkill AI (bao gồm `DataTable` dùng chung và các bảng Admin).

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Table v9, `exceljs`, `jspdf`, `jspdf-autotable`, Vitest, Lucide Icons.  
**Design Spec:** `docs/superpowers/specs/2026-11-22-table-export-excel-pdf-design.md`

---

## Danh sách Task

### Task 1: Cài đặt thư viện `exceljs`, `jspdf`, `jspdf-autotable`
- [x] Chạy lệnh cài đặt các package trong thư mục `frontend`.
- [x] Kiểm tra `package.json` và lockfile đồng bộ thành công.

### Task 2: Xây dựng Module trích xuất dữ liệu bảng (`tableDataExtractor.ts`)
- [x] Viết unit test `tableDataExtractor.test.ts` kiểm tra trích xuất headers, bỏ qua cột action/checkbox, chuyển đổi dữ liệu mảng/badge/ngày thành chuỗi thuần.
- [x] Triển khai hàm `extractTableExportData` và `extractRawDataForExport`.
- [x] Chạy test Vitest để xác nhận `tableDataExtractor.test.ts` PASS.

### Task 3: Xây dựng Module Xuất Excel với `exceljs` (`excelExport.ts`)
- [x] Viết unit test `excelExport.test.ts` kiểm thử tạo workbook, gán tiêu đề SoftSkill AI, định dạng cột, kẻ viền và kích hoạt tải file.
- [x] Triển khai hàm `exportToExcel`.
- [x] Chạy test Vitest để xác nhận `excelExport.test.ts` PASS.

### Task 4: Xây dựng Module Xuất PDF chuẩn Tiếng Việt với `jspdf` & `jspdf-autotable` (`pdfExport.ts`)
- [x] Cung cấp font Unicode tiếng Việt (Roboto-Regular Base64 hoặc VFS) cho `jsPDF`.
- [x] Viết unit test `pdfExport.test.ts` kiểm thử gọi autoTable, cấu hình font tiếng Việt và lưu file.
- [x] Triển khai hàm `exportToPdf`.
- [x] Chạy test Vitest để xác nhận `pdfExport.test.ts` PASS.

### Task 5: Xây dựng UI Component `DataTableExport` & Tích hợp vào `DataTable`
- [x] Viết component `DataTableExport.tsx` hỗ trợ Dropdown Menu xuất Excel & PDF kèm icon và thông báo `toast`.
- [x] Cập nhật `frontend/src/components/ui/data-table.tsx` để hiển thị nút xuất file trên Table Toolbar.
- [x] Cập nhật unit test `frontend/src/components/ui/data-table.test.tsx` kiểm thử nút xuất hiển thị và tương tác bình thường.
- [x] Chạy test `data-table.test.tsx` để xác nhận PASS.

### Task 6: Tích hợp nút Xuất dữ liệu cho các bảng Admin còn lại
- [x] Tích hợp nút xuất dữ liệu vào `AdminPresentationsPage.tsx` (sử dụng `exportRawDataForExport` xuất danh sách phiên thuyết trình đã lọc).
- [x] Tích hợp nút xuất dữ liệu vào `AdminLessonsPage.tsx` (xuất danh sách bài học/chương trình).
- [x] Tích hợp nút xuất dữ liệu vào `AdminDashboardPage.tsx` (xuất danh sách phiên gần đây).

### Task 7: Kiểm thử tổng thể, Typecheck & Hoàn thiện
- [x] Chạy typecheck `npm run typecheck --prefix frontend`.
- [x] Chạy toàn bộ test suites liên quan bằng Vitest.
- [x] Báo cáo kết quả và hướng dẫn người dùng trải nghiệm thực tế.
