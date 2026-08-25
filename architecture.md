# Architecture

## Overview

Two-workspace monorepo. The React client talks to an Express API over `/api` (proxied in dev). Authentication is session-based via **better-auth** backed by Prisma/PostgreSQL.

```
┌─────────────┐   /api/* (Vite proxy, port 5173→3001)   ┌──────────────────┐
│   client    │ ───────────────────────────────────────▶ │      server      │
│ React 19    │ ◀───────────────── JSON ──────────────── │ Express 5        │
│ Vite 6      │                                          │ better-auth      │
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

1. Components use `useTickets()` hook → `services/api.ts` fetch wrapper.
2. Endpoints (all under `/api/tickets`, validated with zod in `routes/tickets.ts`):
   - `GET /api/tickets` — list
   - `GET /api/tickets/:id`
   - `POST /api/tickets` — create
   - `PATCH /api/tickets/:id` — partial update
   - `DELETE /api/tickets/:id` — delete (204)
3. Hook keeps local state consistent after each mutation (prepend on create, replace on update, filter on delete).

## Data Model (Prisma)

- **Ticket**: uuid id, title (varchar 200), description?, status `open|in_progress|closed` (default open), priority `low|medium|high|critical` (default medium), createdAt, updatedAt.
- **User** (better-auth): id, name, unique email, role enum `admin|agent`.
- **Session**: token, expiresAt, ipAddress/userAgent, cascade-deleted with user.
- **Account**: OAuth credentials + password hash carrier, unique `[issuer, accountId]`.
- **Verification**: identifier/value/expiry for email flows.

## Error Handling

- Server: zod validation errors → 400 with `{ error }`; global error middleware → 500 `{ error }`; unknown routes → 404.
- Client: `fetchJson` throws on non-OK responses using server's `error` message; LoginPage maps raw messages to friendly Persian text (invalid credentials / rate limit / network).

## Environment

- `server/.env`: `DATABASE_URL`, `PORT` (default 3001), `CLIENT_URL`, better-auth secret vars.
- Dev CORS allows any localhost port (Vite may bump ports); production restricted to `CLIENT_URL`.

## Future Direction (from project-scope.md, not yet implemented)

Multi-agent AI email support: Gmail ingestion → auto ticket creation → AI classification/summarization/knowledge retrieval/response generation, admin-managed AI agents, PDF knowledge base. See [progress.md](./progress.md) for status.
