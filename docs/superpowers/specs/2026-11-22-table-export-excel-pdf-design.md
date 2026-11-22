# Bảng & Thiết kế Kỹ thuật Xuất file Excel (.xlsx) & PDF (.pdf) cho Hệ thống Bảng

> **Mã thiết kế:** 2026-11-22-table-export-excel-pdf-design  
> **Trạng thái:** Đã duyệt bởi người dùng  
> **Mục tiêu:** Xây dựng tính năng xuất file Excel (.xlsx) và PDF (.pdf) chất lượng cao cho toàn bộ các bảng trong hệ thống SoftSkill AI, hỗ trợ tiếng Việt có dấu chuẩn Unicode UTF-8, tự động lấy toàn bộ dữ liệu thỏa mãn bộ lọc hiện tại, và tích hợp chuẩn hóa vào component `DataTable` cũng như các bảng Admin.

---

## 1. Yêu cầu & Quyết định Kiến trúc

### 1.1 Quyết định của người dùng
1. **Phương thức triển khai:** Triển khai **Client-side Export** trực tiếp trên Frontend (React 19 + TanStack Table v9).
2. **Dữ liệu xuất:** Xuất **toàn bộ dữ liệu thỏa mãn bộ lọc hiện tại** (`table.getFilteredRowModel().rows`), không chỉ giới hạn ở trang đang phân trang (5-10 dòng).
3. **Phạm vi áp dụng:** Áp dụng cho **tất cả các bảng** trong hệ thống:
   - Các bảng dùng `DataTable` (`AdminUsersPage`, `PracticeSetupPage`).
   - Các bảng trong phân hệ Admin (`AdminPresentationsPage`, `AdminLessonsPage`, `AdminDashboardPage`).

### 1.2 Thư viện & Công nghệ lựa chọn
- **Excel (.xlsx):** `exceljs`
  - *Lý do:* Hỗ trợ trình duyệt tốt (`writeBuffer`), cho phép tùy biến kiểu dáng (font đậm, màu nền tiêu đề xanh `#19345d` theo nhận diện thương hiệu SoftSkill AI, viền mỏng `#e2e8f0`, tự động tính toán độ rộng cột theo nội dung dài nhất).
- **PDF (.pdf):** `jspdf` + `jspdf-autotable`
  - *Lý do:* Tạo bảng PDF linh hoạt, hỗ trợ auto layout và ngắt trang thông minh.
  - *Giải pháp Font Tiếng Việt:* Tích hợp font Unicode tiếng Việt (Roboto-Regular) dạng Base64/VFS nạp vào jsPDF, đảm bảo 100% không bị lỗi font/rác chữ khi xuất các từ tiếng Việt như "Quản trị viên", "Đang hoạt động", "Học viên",...

---

## 2. Kiến trúc & Thiết kế Chi tiết

### 2.1 Luồng xử lý dữ liệu (Data Pipeline)

```
[TanStack Table Instance]
   │
   ├─► Lấy danh sách cột khả dụng (Loại bỏ cột 'select', 'actions')
   ├─► Lấy tiêu đề cột (từ columnDef.meta.title hoặc header)
   ├─► Lấy toàn bộ hàng đã lọc: table.getFilteredRowModel().rows
   │
   ▼
[Data Normalizer (src/core/utils/export/tableDataExtractor.ts)]
   │
   ├─► Trích xuất cell value thành text thuần
   ├─► Xử lý dữ liệu đặc thù:
   │     • Array roles: ['student', 'admin'] -> 'Sinh viên, Quản trị viên'
   │     • Status: 'active' -> 'Đang hoạt động', 'suspended' -> 'Đã khóa'
   │     • Boolean/Verification: format 'Đã xác minh' / 'Chưa xác minh'
   │     • Ngày tháng: format 'DD/MM/YYYY HH:mm'
   │
   ▼
┌───────────────────────────┬───────────────────────────┐
│                           │                           │
▼                           ▼                           ▼
[Excel Exporter]            [PDF Exporter]              [Trực quan hóa]
• Tạo Worksheet             • Khởi tạo jsPDF            • Dropdown button trên Toolbar
• Thêm Title + Info block   • Nạp Vietnamese Font       • Hiển thị Toast thông báo
• Áp dụng Header Styling    • autoTable (SoftSkill Blue)• Tự động tải file về máy
• Auto-fit Column Widths    • Thêm Footer số trang
• Xuất Blob & Tải về (.xlsx)• doc.save(.pdf)
```

### 2.2 Đặc tả Module Tiện ích (`src/core/utils/export/`)

1. **`tableDataExtractor.ts`**:
   - `extractTableExportData(table: Table<any>, options?: ExportExtractOptions): ExportNormalizedData`
   - Trả về:
     - `headers: { key: string; label: string }[]`
     - `rows: Record<string, string | number>[]`
     - `summary: { totalRows: number; exportedAt: string; filterDescription?: string }`

2. **`excelExport.ts`**:
   - Nhận `ExportNormalizedData`, tạo workbook `ExcelJS.Workbook()`.
   - Title Row: Tên bảng (In hoa, cỡ 14, Bold).
   - Metadata Row: "Ngày xuất: DD/MM/YYYY HH:mm - Hệ thống: SoftSkill AI - Tổng số: X bản ghi".
   - Header Row: Nền xanh navy `#19345d`, chữ trắng, căn giữa, bold.
   - Data Rows: Kẻ bảng mỏng `#cbd5e1`, alternate striping (hàng chẵn nền trắng, hàng lẻ nền xám nhẹ `#f8fafc`).
   - Tự động gán độ rộng cột (tối thiểu 12, tối đa 45).

3. **`pdfExport.ts`**:
   - Khởi tạo `new jsPDF({ orientation: headers.length > 5 ? 'landscape' : 'portrait' })`.
   - Thêm font tiếng Việt vào VFS của jsPDF.
   - Vẽ Header SoftSkill AI, tiêu đề tài liệu và thông tin xuất.
   - Gọi `autoTable(doc, { head, body, theme: 'grid', styles: { font: 'Roboto', fontSize: 9 } })`.
   - Vẽ Footer số trang: "Trang X / Y" ở chân trang.

4. **`DataTableExport.tsx` (`src/components/ui/data-table-export.tsx`)**:
   - Component Dropdown Menu với Trigger Button:
     - Icon `Download` + Chữ "Xuất file".
     - Option 1: `FileSpreadsheet` + "Xuất Excel (.xlsx)".
     - Option 2: `FileText` + "Xuất PDF (.pdf)".
   - Quản lý trạng thái loading `isExporting` và hiển thị thông báo với `sonner` (`toast.success`, `toast.error`).

---

## 3. Danh sách màn hình & Điểm tích hợp

1. **`DataTable` Component (`src/components/ui/data-table.tsx`)**:
   - Thêm props:
     - `enableExport?: boolean` (mặc định `true`)
     - `exportFileName?: string`
     - `exportTitle?: string`
   - Đặt `DataTableExport` vào thanh toolbar cạnh `DataTableViewOptions`.
2. **`AdminUsersPage.tsx`**:
   - Tự động thừa hưởng tính năng xuất từ `DataTable` với tên file `danh-sach-nguoi-dung`.
3. **`AdminPresentationsPage.tsx`**:
   - Thêm nút xuất file vào toolbar `AdminToolbar` để xuất danh sách các phiên thuyết trình theo bộ lọc ngày/điểm/trạng thái.
4. **`AdminLessonsPage.tsx`**:
   - Thêm nút xuất file vào `AdminToolbar` để xuất danh sách bài học và chương trình đào tạo.
5. **`AdminDashboardPage.tsx`**:
   - Thêm nút xuất bảng dữ liệu các phiên thuyết trình gần đây.
6. **`PracticeSetupPage.tsx`**:
   - Tự động thừa hưởng tính năng xuất từ `DataTable` cho bảng lịch sử luyện tập.

---

## 4. Kế hoạch Kiểm thử & Tiêu chí nghiệm thu (Acceptance Criteria)

- [ ] File Excel mở được bằng Microsoft Excel / Google Sheets, không bị cảnh báo file hỏng.
- [ ] Tiêu đề cột và dữ liệu tiếng Việt hiển thị chính xác 100%, không lỗi font.
- [ ] File PDF mở chuẩn trên trình duyệt, các từ tiếng Việt hiển thị trơn tru, hỗ trợ cả khổ Dọc (Portrait) và Ngang (Landscape).
- [ ] Khi lọc dữ liệu (ví dụ: chỉ lọc tài khoản "active"), file xuất ra chỉ chứa đúng các hàng thỏa mãn bộ lọc.
- [ ] Các cột kỹ thuật như checkbox, dropdown hành động không bị xuất thừa vào file.
- [ ] Toàn bộ unit tests mới và cũ đều pass `vitest run`.
