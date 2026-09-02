# Architecture

## Overview

Two-workspace monorepo. The React client talks to an Express API over `/api` (proxied in dev). Authentication is session-based via **better-auth** backed by Prisma/PostgreSQL.

```
┌─────────────┐   /api/* (Vite proxy, port 5173→3001)   ┌──────────────────┐
│   client    │ ───────────────────────────────────────▶ │      server      │
│ React 19    │ ◀───────────────── JSON ──────────────── │ Express 5        │
│ Vite 6      │   axios + TanStack Query                 │ better-auth      │
│ Tailwind v4 │                                          │ Prisma 7 → PG    │
└─────────────┘                                          └──────────────────┘
```

## Request Flows

### Auth (better-auth)

1. Client calls `auth.signIn.email()` from `client/src/lib/auth.ts` (relative baseURL).
2. Express mounts the better-auth handler at `app.all('/api/auth/*splat', toNodeHandler(auth))` (`server/src/index.ts`).
3. `server/src/auth.ts` configures better-auth with:
   - `@better-auth/prisma-adapter` (models: user, session, account, verification)
   - email/password plugin; sessions stored in DB (cookie-based)
   - extra `role` field on user (`admin | agent`, default `agent`)
4. On success, `AuthContext.refetchSession()` loads `{ user, session }` into React state.
5. `ProtectedRoute` renders children only with a session; otherwise redirects to `/login`.

### Tickets CRUD

1. Components use `useTickets()` hook — TanStack Query (`useQuery` + `useMutation`) over the axios instance in `services/api.ts`.
2. Endpoints (all under `/api/tickets`, validated with zod in `routes/tickets.ts`):
   - `GET /api/tickets` — list
   - `GET /api/tickets/:id`
   - `POST /api/tickets` — create
   - `PATCH /api/tickets/:id` — partial update
   - `DELETE /api/tickets/:id` — delete (204, admin only)
3. Mutations keep the cache consistent via `setQueryData` (prepend on create, replace on update, filter on delete); `refetch` re-runs the query.

### Users (admin only)

1. `useUsers()` — `useQuery(['users'])` with `enabled: isAdmin && !authLoading` (agents never fire the request).
2. `GET /api/users` (`routes/users.ts`) is guarded by `requireAuth` + `requireRole('admin')` — agents get 403.
3. `UsersPage` gates the UI on `session.user.role === 'admin'` (defense in depth); agents see an access-denied message, admins see `UserTable` + a back button to `/dashboard`.

## Data Model (Prisma)

- **Ticket**: uuid id, title (varchar 200), description?, status `open|in_progress|closed` (default open), priority `low|medium|high|critical` (default medium), createdAt, updatedAt.
- **User** (better-auth): id, name, unique email, role enum `admin|agent`.
- **Session**: token, expiresAt, ipAddress/userAgent, cascade-deleted with user.
- **Account**: OAuth credentials + password hash carrier, unique `[issuer, accountId]`.
- **Verification**: identifier/value/expiry for email flows.

## Error Handling

- Server: zod validation errors → 400 with `{ error }`; global error middleware → 500 `{ error }`; unknown routes → 404.
- Client: the axios `request()` helper in `services/api.ts` throws on non-OK responses using the server's `error` message and redirects to `/login` on 401; LoginPage maps raw messages to friendly Persian text (invalid credentials / rate limit / network).

## Testing

Two layers, both green in CI-able fashion:

- **Component tests** (`npm run test`): Vitest 4 + React Testing Library + jsdom, configured in `client/vite.config.ts` (jsdom, threads pool) with setup in `client/src/test/setup.ts`. Specs are colocated (`UserTable.test.tsx`, `UsersPage.test.tsx`). Module boundaries are mocked with `vi.mock` (`services/api`, `context/AuthContext`, `react-router-dom`'s `useNavigate`); TanStack Query runs for real against a fresh `QueryClient` (retry off) per test. Covers user list: role gating (agents never fetch), error/retry, skeletons, empty state, back navigation.
- **E2E tests** (`npm run test:e2e`): Playwright, config at repo root `playwright.config.ts` — auto-starts API (:3100, NODE_ENV=test) + Vite (:5177) and provisions a `helpdesk_test` database via `e2e/global-setup.ts`. 53 scenarios over the login page (validation matrix, a11y, keyboard, fault injection via `page.route`) and auth flows (sign-in/out, sessions, guards, security edge cases).

## Environment

- `server/.env`: `DATABASE_URL`, `PORT` (default 3001), `CLIENT_URL`, better-auth secret vars.
- Dev CORS allows any localhost port (Vite may bump ports); production restricted to `CLIENT_URL`.

## Future Direction (from project-scope.md, not yet implemented)

Multi-agent AI email support: Gmail ingestion → auto ticket creation → AI classification/summarization/knowledge retrieval/response generation, admin-managed AI agents, PDF knowledge base. See [progress.md](./progress.md) for status.
