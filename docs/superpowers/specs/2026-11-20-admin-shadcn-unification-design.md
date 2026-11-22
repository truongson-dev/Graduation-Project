# Admin Shadcn UI Component Synchronization Design

**Date:** 2026-11-20
**Status:** Approved

## 1. Overview & Goals
Synchronize and standardize all user interface components in the Admin section of the application (`/admin/*`) using official shadcn/ui components:
- Replace custom sidebar layout in `AdminShell` with shadcn's official `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarFooter`, and `SidebarRail`.
- Standardize the Header with shadcn `Input`, an interactive Notification Popover/DropdownMenu with unread badges, and an Admin Profile DropdownMenu using shadcn `Avatar`.
- Modernize the toolbar (`AdminToolbar.tsx`) with shadcn `Input` and styled slots.
- Standardize data tables across `AdminUsersPage`, `AdminPresentationsPage`, `AdminLessonsPage`, and `AdminDashboardPage` using shadcn `Table` primitives (`Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`), shadcn `Badge` for roles/statuses, and shadcn `Button` for table actions.
- Standardize metric KPI cards in `AdminDashboardPage` using shadcn `Card`.
- Preserve 100% of existing API integration, server-side pagination, drawers/modals, and ensure all existing Vitest test suites pass.

## 2. Component Architecture

### A. AdminShell (`src/features/admin/components/AdminShell.tsx`)
1. **Sidebar (`components/ui/sidebar`)**:
   - Wrap with `SidebarProvider` (supporting defaultOpen / controlled toggle).
   - `SidebarHeader`: `BrandMark`, "SoftSkill AI" logo text, "Admin Console" badge.
   - `SidebarContent`: `SidebarMenu` with `SidebarMenuItem` and `SidebarMenuButton asChild` iterating over `adminNavItems`. Active route highlighted with shadcn tokens. Tooltips enabled when collapsed.
   - `SidebarFooter`: `LogOut` action button with tooltip.
   - Responsive/mobile behavior supported via `SidebarTrigger` or toggle button maintaining `aria-label="Thu gọn sidebar"` and `aria-label="Mở menu"`.
2. **Header (`AdminShell.tsx`)**:
   - `Input` for system search with `Search` icon.
   - **Notification Button**:
     - `Button` (`variant="ghost"`, `size="icon"`, `aria-label="Thông báo"`) with `Bell` icon and unread count badge.
     - `DropdownMenu` containing recent alerts/activities (e.g. pending feedback, recent submissions, system updates) and link to `/admin/notifications` ("Xem tất cả thông báo").
   - **Admin Profile Menu**:
     - `Avatar`, `AvatarImage`, `AvatarFallback` displaying admin initials.
     - `DropdownMenu` containing admin name, role, quick link to settings, and logout action.

### B. AdminToolbar (`src/features/admin/components/AdminToolbar.tsx`)
- Standardized search bar using shadcn `Input` with search icon prefix.
- Flex container for `filters`, `action`, and child slots.

### C. Data Tables & Status Badges
1. **`AdminUsersPage.tsx`**:
   - Replace `<table>` elements with shadcn `Table`, `TableHeader`, `TableHead`, `TableBody`, `TableRow`, `TableCell`.
   - Replace raw user avatar with shadcn `Avatar`.
   - Replace role/status labels with shadcn `Badge` (semantic colors: `admin` -> rose, `instructor` -> purple, `student` -> blue; `active` -> emerald, `suspended` -> rose).
   - Replace action buttons with shadcn `Button` variants (`ghost`, `outline`).
2. **`AdminPresentationsPage.tsx`**:
   - Replace raw presentation table with shadcn `Table`.
   - Replace presentation status indicators with shadcn `Badge`.
   - Replace action buttons with shadcn `Button`.
3. **`AdminLessonsPage.tsx`**:
   - Replace lesson lists and action buttons with shadcn `Table`, `Badge`, `Button`.
4. **`AdminDashboardPage.tsx`**:
   - KPI metric stats converted to shadcn `Card` (`CardHeader`, `CardTitle`, `CardContent`).
   - Recent presentation sessions table converted to shadcn `Table` with shadcn `Badge`.

## 3. Implementation Phasing
- **Phase 1**: Update `AdminShell.tsx` and verify `AdminShell.test.tsx`.
- **Phase 2**: Update `AdminToolbar.tsx` and verify `AdminToolbar.test.tsx`.
- **Phase 3**: Update `AdminUsersPage.tsx` and verify `AdminUsersPage.test.tsx`.
- **Phase 4**: Update `AdminPresentationsPage.tsx`, `AdminLessonsPage.tsx`, and `AdminDashboardPage.tsx` and verify corresponding tests.
- **Phase 5**: Full test suite regression run (`pnpm -C frontend test`) and Biome lint check.
