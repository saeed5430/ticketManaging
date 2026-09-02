# Progress

Last updated: 2026-09-02

## User Management E2E (2026-09-02)

- [x] `e2e/users-management.spec.ts` — 24 Playwright tests (suite total 77, all green): access control (admin/agent/unauth), read, create (validation matrix incl. Persian+English names, uppercase email normalization, duplicate 409 via UI, credentials sign-in), update (prefill, name-only, password rotation, empty-password-keeps, duplicate, cancel), soft delete (confirm/notice dialogs, reload persistence, deleted sign-in blocked, API guards 403/404/409/401), session revocation (second browser context bounced to /login), navigation. Unique per-run emails keep re-runs idempotent (persistent helpdesk_test DB)

## User Soft Delete (2026-09-01)

- [x] Prisma: `deletedAt DateTime?` on User (migration `20260901185928_add_user_soft_delete`)
- [x] `DELETE /api/users/:id` (admin only, agents only): soft-delete (stamps `deletedAt`) + revokes all user sessions in a transaction; admin targets → 403, already-deleted → 409, unknown → 404
- [x] `GET /api/users` excludes soft-deleted users
- [x] better-auth `databaseHooks.session.create.before`: soft-deleted users cannot sign in again (`APIError.from('FORBIDDEN')`, code `ACCOUNT_DELETED`); LoginPage maps it to «حساب کاربری شما حذف شده است.»
- [x] `DeleteUserDialog` (confirm) + `UserDeletedDialog` (post-delete notice: «کاربر حذف شد…»); `UserTable` trash button on agent rows only (spinner while deleting, actions disabled), server errors shown inside confirm dialog
- [x] Deleted agent's live session → 401 on next request → client redirects to /login
- [x] Component tests: 50 total green; verified E2E in browser (two contexts): agent bounced to /login after delete, cannot re-sign-in, notice dialog correct

## User Editing + Navbar Polish (2026-09-01)

- [x] `PATCH /api/users/:id` (admin only): zod-validated (name ≥3, email; password optional — omitted/empty keeps current); updates credential account hash when password given; 409 duplicate email, 404 unknown id
- [x] `UserDialog` replaces `AddUserDialog`: single component with `mode: 'create' | 'edit'`; edit mode prefills name/email and empty password («برای حفظ رمز فعلی خالی بگذارید»)
- [x] `UserTable`: new «عملیات» column with per-row pencil edit button (aria-label `ویرایش <name>`)
- [x] Navbar: «کاربران» link hidden for agents; header shows `<name> (<role>)`; cursor-pointer on «خروج»
- [x] DashboardPage: cursor-pointer on «تیکت جدید»
- [x] Component tests: 34 total green (`UserDialog` 17: create 11 + edit 6; `UserTable` 5; `UsersPage` 12)
- [x] Verified in browser: agent login hides users link + shows name; admin pencil-edit flow prefills dialog, saves (table updates via `setQueryData`), password kept when field empty; API checks: PATCH 200/400/404/409/401, old password still works after name-only PATCH

## User Creation (2026-09-01)

- [x] `POST /api/users` (admin only): zod-validated (name ≥3, email, password ≥8), creates user with forced `agent` role + better-auth credential account (`hashPassword`, `local:credential` — seed pattern) in a transaction; duplicate email → 409
- [x] `AddUserDialog` (shadcn dialog + react-hook-form): name/email/password fields validated with zod schema (`@hookform/resolvers`, mirrors server schema), Persian error messages, email input `dir="ltr"`, duplicate-email server error mapped to the email field; dialog resets on open
- [x] Dialog close button moved to top-left (default shadcn position overlaps the RTL title); custom `DialogClose` in `AddUserDialog` with `showCloseButton={false}`
- [x] Users page: «افزودن کاربر» button above the table opens the dialog; new user prepended to the table via `setQueryData` in `useUsers.createUser`
- [x] Component tests: `AddUserDialog.test.tsx` (11) + UsersPage dialog-integration tests (3) — 26 total green
- [x] Verified agent login E2E in browser (admin → create agent via dialog → logout → agent sign-in → dashboard); agent sign-in confirmed working at API, Vite-proxy, and UI layers

## Data Layer (2026-08-31)

- [x] Axios replaces raw `fetch` for all API calls (`client/src/services/api.ts`): shared instance, `request()` helper keeps 401→`/login` redirect, `{ error }` extraction, 204 handling
- [x] TanStack Query v5 (`@tanstack/react-query`): `QueryClientProvider` in `main.tsx`; `useTickets` uses `useQuery(['tickets'])` + `useMutation`s with `setQueryData` cache updates; `useUsers` uses `useQuery(['users'])` with `enabled: isAdmin`
- [x] Skeleton loading: shadcn `skeleton` component; `TicketTable`/`UserTable` render table-shaped skeletons (4 rows) while their queries load

## Users Management (2026-08-31)

- [x] `GET /api/users` (admin only: `requireAuth` + `requireRole('admin')`), returns id/name/email/role/emailVerified/image/createdAt
- [x] `UsersPage` with `UserTable` (name, email, role badge, verified, join date — Persian labels/dates); role-gated UI, agents see access-denied message
- [x] Back button → `/dashboard` (cursor-pointer, outline style)

## E2E Testing (2026-08-31)

- [x] Playwright suite (`npm run test:e2e`): 53 tests covering login page (render, validation matrix, error clearing, a11y, keyboard/submitting state) and auth flows (sign-in/out, sessions, route guards, network fault injection, security edge cases) — all green
- [x] Global setup provisions `helpdesk_test` DB + seeds admin (`e2e-admin@test.local`)

## Security Hardening (2026-08-25, post-audit)

Audit findings resolved:

- [x] F-01 (Critical): `requireAuth` middleware on all `/api/tickets` routes — unauthenticated requests get 401
- [x] F-02 (High): `requireRole` middleware; DELETE ticket = admin-only (403 for agent)
- [x] F-03 (High): admin credential hint removed from LoginPage; seed enforces ≥12-char ADMIN_PASSWORD and only resets password with `SEED_RESET_PASSWORD=true`
- [x] F-04 (Medium): better-auth rateLimit enabled in all envs (60s/100 req; sign-in 5/min); express-rate-limit on `/api/tickets` (300/min)
- [x] F-05 (Medium): helmet security headers
- [x] F-06 (Low): fail-fast when CLIENT_URL missing in production; Secure cookies forced in production
- [x] F-07 (Low): generated Prisma client untracked + gitignored; server postinstall runs `prisma generate`
- [x] F-08 (Info): zod tightened — description max 5000 chars, empty PATCH body rejected
- [x] F-09 (Info): PATCH/DELETE distinguish Prisma P2025 (404) from real errors (logged + 500)
- [x] F-10 (Info): shadcn moved to devDependencies. Prisma toolchain advisory (deepmerge-ts) NOT fixable without downgrade to v6 — awaiting upstream patch
- [x] F-11 (Info): client api.ts redirects to /login on 401 (expired session)

## Implemented

### Backend
- [x] Express 5 server (port 3001) with CORS, JSON parsing, error middleware, `/api/health`
- [x] Prisma 7 + PostgreSQL; migrations: init, better-auth tables, account issuer fix, user role
- [x] better-auth session auth with Prisma adapter, email/password, `role` field (`admin|agent`)
- [x] Tickets CRUD routes with zod validation (`/api/tickets`)
- [x] Seed script creating admin user

### Frontend — Foundation
- [x] Vite + React 19 + Tailwind v4 setup, `@/` alias, `/api` proxy
- [x] shadcn/ui initialized (Nova preset, neutral base): alert, badge, button, card, input, label, select, table, textarea installed
- [x] Theme CSS variables (light/dark) in `index.css`
- [x] Vazirmatn font applied globally (Regular/Medium/SemiBold); Geist removed

### Frontend — Features
- [x] Auth context (session state, signIn/signOut) + ProtectedRoute
- [x] Login page: shadcn Card/Input/Label/Button/Alert, react-hook-form validation, Persian error mapping, shake animation on errors
- [x] Dashboard page: ticket create/edit form (shadcn Select for status/priority), tickets table (shadcn Table + Badge), loading/empty/error states, retry button
- [x] Navbar: brand, role label, logout (shadcn Button outline)

## Pending / Next Steps

- [ ] AI features from project-scope.md: email ingestion (Gmail), auto ticket creation from emails, AI classification/prioritization/summarization, knowledge retrieval, response generation, human handoff
- [ ] Admin management screens (AI agents, models, knowledge base)
- [x] Role-based access control in API (`requireRole` middleware; DELETE ticket and GET users are admin-only)
- [x] Role-based access control in API (`requireRole` middleware; DELETE ticket and GET users are admin-only)
- [x] User CRUD (create/edit/soft-delete agents) — all done; hard-delete/restore-from-trash pending
- [ ] Ticket detail view / pagination / search & filters
- [ ] Dark mode toggle (variables exist, no switcher yet)
- [x] E2E tests (Playwright, 53 passing)
- [x] Component tests (Vitest + React Testing Library, jsdom): `UserTable` (4 tests) + `UsersPage` (8 tests: role gating, error/retry, skeleton, back button) — `npm run test`
- [ ] Unit tests for remaining components/pages (tickets, login, navbar)
- [ ] Lint setup: eslint scripts exist in package.json but eslint is not installed
- [ ] Docker containerization

## Known Notes

- Client build bundles all Vazirmatn weights (~50 KB each woff2); browsers only fetch weights actually used.
- better-auth does not reject failed sign-in — `AuthContext.signIn` throws manually so LoginPage shows the error box.
- Vite may bump dev port when 5173 is busy; server CORS already allows any localhost port in dev.
- First Vitest run on Windows can take ~1 min (cold workers); subsequent runs are ~3-5 s (threads pool configured in `client/vite.config.ts`).
- `opencode.json` is gitignored (local tool config).
