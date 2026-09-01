# Progress

Last updated: 2026-08-31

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
- [ ] User CRUD (create/edit/delete agents) — currently users list is read-only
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
