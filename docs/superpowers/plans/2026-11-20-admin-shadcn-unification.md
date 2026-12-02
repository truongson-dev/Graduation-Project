# Admin Shadcn UI Component Synchronization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Synchronize and standardize all user interface components in the Admin section (`AdminShell`, `AdminToolbar`, `AdminUsersPage`, `AdminPresentationsPage`, `AdminLessonsPage`, `AdminDashboardPage`) using official shadcn/ui components (`Sidebar`, `DropdownMenu`, `Avatar`, `Input`, `Button`, `Table`, `Badge`, `Card`).

**Architecture:** Use shadcn's official `SidebarProvider` and `Sidebar` primitive system for layout and navigation; add a notification dropdown with unread badge and admin profile dropdown with avatar to the header; replace raw HTML tables with shadcn `Table` primitives and replace ad-hoc badges/buttons/cards with shadcn `Badge`, `Button`, and `Card`, while preserving 100% of existing API integration, query params, server-side pagination, and tests.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Lucide Icons, Vitest, Testing Library, Biome.

**Spec:** `docs/superpowers/specs/2026-11-20-admin-shadcn-unification-design.md`

## Global Constraints
- Do NOT change backend APIs or API hooks (`useAdminUsers`, `useAdminDashboard`, `useLogout`, `useMe`).
- Retain existing navigation paths in `adminNavItems`.
- Retain test aria-labels: `aria-label="Thu gọn sidebar"` and `aria-label="Mở menu"`.
- All Vitest test suites must pass without regression.

---

### Task 1: AdminShell Modernization (`AdminShell.tsx`)

**Files:**
- Modify: `frontend/src/features/admin/components/AdminShell.tsx`
- Modify: `frontend/src/features/admin/components/AdminShell.test.tsx`

**Interfaces:**
- Consumes:
  - `@/components/ui/sidebar`: `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarFooter`, `SidebarRail`
  - `@/components/ui/dropdown-menu`: `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuSeparator`, `DropdownMenuLabel`, `DropdownMenuGroup`
  - `@/components/ui/avatar`: `Avatar`, `AvatarImage`, `AvatarFallback`
  - `@/components/ui/button`: `Button`
  - `@/components/ui/input`: `Input`
  - `@/components/ui/badge`: `Badge`
- Produces:
  - `export function AdminShell({ children, title, description, action }: AdminShellProps)`
  - `export const adminNavItems: AdminNavItem[]`

- [ ] **Step 1: Write tests for AdminShell notifications and profile dropdown**

In `frontend/src/features/admin/components/AdminShell.test.tsx`, add tests for notification button and profile dropdown:
```tsx
it('renders notification button with unread count and opens dropdown', () => {
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <AdminShell title="Test">
        <div>Content</div>
      </AdminShell>
    </MemoryRouter>
  );

  const notificationBtn = screen.getByRole('button', { name: /thông báo/i });
  expect(notificationBtn).toBeTruthy();
});
```

- [ ] **Step 2: Run test to check current behavior**

Run: `pnpm -C frontend vitest run src/features/admin/components/AdminShell.test.tsx`
Expected: FAIL until notification button is implemented.

- [ ] **Step 3: Update `AdminShell.tsx` with shadcn Sidebar, Header, Notification, and Avatar Dropdown**

Implement `AdminShell.tsx` using:
- `SidebarProvider` and `Sidebar` with `SidebarHeader`, `SidebarContent`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarFooter`, `SidebarRail`.
- Top header with search `Input`, notification `Button` + `DropdownMenu` with notification list + link to `/admin/notifications`, and admin profile with `Avatar` + `DropdownMenu`.
- Keep collapse and mobile menu toggle buttons with matching aria labels for test compatibility.

- [ ] **Step 4: Run test to verify it passes**

Run: `pnpm -C frontend vitest run src/features/admin/components/AdminShell.test.tsx`
Expected: PASS

- [ ] **Step 5: Verify formatting & types**

Run: `pnpm -C frontend typecheck`

---

### Task 2: AdminToolbar Modernization (`AdminToolbar.tsx`)

**Files:**
- Modify: `frontend/src/features/admin/components/AdminToolbar.tsx`
- Test: `frontend/src/features/admin/components/AdminToolbar.test.tsx`

**Interfaces:**
- Consumes:
  - `@/components/ui/input`: `Input`
- Produces:
  - `export function AdminToolbar({ placeholder, value, onChange, searchValue, onSearchChange, action, filters, children, className }: AdminToolbarProps)`

- [ ] **Step 1: Update `AdminToolbar.tsx` to use shadcn `Input`**

Replace raw `<input>` with shadcn `Input` while preserving `value`, `placeholder`, `aria-label`, and `onChange`/`onSearchChange` handlers.

- [ ] **Step 2: Run test to verify it passes**

Run: `pnpm -C frontend vitest run src/features/admin/components/AdminToolbar.test.tsx`
Expected: PASS

---

### Task 3: AdminUsersPage Modernization (`AdminUsersPage.tsx`)

**Files:**
- Modify: `frontend/src/features/admin/pages/AdminUsersPage.tsx`
- Test: `frontend/src/features/admin/pages/AdminUsersPage.test.tsx`

**Interfaces:**
- Consumes:
  - `@/components/ui/table`: `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`
  - `@/components/ui/badge`: `Badge`
  - `@/components/ui/avatar`: `Avatar`, `AvatarImage`, `AvatarFallback`
  - `@/components/ui/button`: `Button`

- [ ] **Step 1: Refactor user table in `AdminUsersPage.tsx`**

- Replace `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, `<td>` with shadcn `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`.
- Replace custom avatar image/initials with shadcn `Avatar`, `AvatarImage`, `AvatarFallback`.
- Replace role and status spans with shadcn `Badge`.
- Replace action buttons (details, reset password, edit, toggle status) with shadcn `Button` (`variant="ghost"`, `size="icon"`).

- [ ] **Step 2: Run test to verify it passes**

Run: `pnpm -C frontend vitest run src/features/admin/pages/AdminUsersPage.test.tsx`
Expected: PASS

---

### Task 4: AdminPresentationsPage & AdminLessonsPage Modernization

**Files:**
- Modify: `frontend/src/features/admin/pages/AdminPresentationsPage.tsx`
- Modify: `frontend/src/features/admin/pages/AdminLessonsPage.tsx`
- Test: `frontend/src/features/admin/pages/AdminPresentationsPage.test.tsx`

**Interfaces:**
- Consumes:
  - `@/components/ui/table`: `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`
  - `@/components/ui/badge`: `Badge`
  - `@/components/ui/button`: `Button`

- [ ] **Step 1: Refactor presentation table in `AdminPresentationsPage.tsx`**

- Replace presentation table with shadcn `Table` primitives.
- Replace status indicators with shadcn `Badge`.
- Replace view details / action buttons with shadcn `Button`.

- [ ] **Step 2: Refactor lessons and modules in `AdminLessonsPage.tsx`**

- Replace raw table with shadcn `Table` primitives.
- Replace status badges with shadcn `Badge`.
- Replace lesson action buttons with shadcn `Button`.

- [ ] **Step 3: Run test to verify it passes**

Run: `pnpm -C frontend vitest run src/features/admin/pages/AdminPresentationsPage.test.tsx`
Expected: PASS

---

### Task 5: AdminDashboardPage Modernization (`AdminDashboardPage.tsx`)

**Files:**
- Modify: `frontend/src/features/admin/pages/AdminDashboardPage.tsx`
- Test: `frontend/src/features/admin/pages/AdminDashboardPage.test.tsx`

**Interfaces:**
- Consumes:
  - `@/components/ui/card`: `Card`, `CardHeader`, `CardTitle`, `CardContent`, `CardDescription`
  - `@/components/ui/table`: `Table`, `TableHeader`, `TableBody`, `TableHead`, `TableRow`, `TableCell`
  - `@/components/ui/badge`: `Badge`

- [ ] **Step 1: Refactor metric stat cards and recent table in `AdminDashboardPage.tsx`**

- Convert the 5 KPI metric cards to shadcn `Card` (`CardHeader`, `CardTitle`, `CardContent`).
- Convert the recent presentation sessions table to shadcn `Table`, `TableHeader`, `TableBody`, `TableRow`, `TableCell` and shadcn `Badge`.

- [ ] **Step 2: Run test to verify it passes**

Run: `pnpm -C frontend vitest run src/features/admin/pages/AdminDashboardPage.test.tsx`
Expected: PASS

---

### Task 6: Full Regression Verification & Lint

**Files:**
- Entire frontend test suite

- [ ] **Step 1: Run type check**

Run: `pnpm -C frontend typecheck`
Expected: PASS (0 errors)

- [ ] **Step 2: Run all frontend tests**

Run: `pnpm -C frontend vitest run`
Expected: All test suites PASS (176+ tests)

- [ ] **Step 3: Run Biome lint**

Run: `pnpm -C frontend lint`
Expected: 0 lint errors
