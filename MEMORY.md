# Project Memory

Memory bank for the **Ticket Managing** project. Read these files to restore full context about the implemented system.

| File | Purpose |
|------|---------|
| [project-structure.md](./project-structure.md) | Annotated directory tree of client, server, prisma |
| [architecture.md](./architecture.md) | System design, data model, API surface, auth flow |
| [conventions.md](./conventions.md) | UI theme (shadcn), Vazirmatn font, RTL & code rules |
| [progress.md](./progress.md) | Implemented vs pending work |

Related planning docs: [project-scope.md](./project-scope.md) · [techstack.md](./techstack.md) · [implementation.md](./implementation.md)

## Quick Facts

- Fullstack TypeScript monorepo (npm workspaces): `client` + `server`
- Frontend: React 19 + Vite 6 + Tailwind CSS v4 + shadcn/ui (Nova preset, neutral base)
- Data layer: **TanStack Query** for server state + **Axios** HTTP client (`client/src/services/api.ts`)
- Backend: Express 5 + Prisma 7 (PostgreSQL) + better-auth (session-based)
- UI language: Persian (fa) — RTL layout, `Vazirmatn` font applied globally
- Dev ports: client `5173` (proxies `/api` → server `3001`)
- E2E: Playwright (`npm run test:e2e`), 53 tests green; test DB `helpdesk_test`, API :3100 / app :5177
- Component tests: Vitest + RTL in client (`npm run test`), colocated `*.test.tsx`, jsdom
- Seed admin: `admin@admin.com` / `admin`

## Commands

```bash
npm run dev          # run server + client concurrently (root)
npm run build        # build all workspaces
npm run typecheck    # tsc --noEmit in all workspaces
npm run test         # component tests (Vitest + RTL, client)
npm run test:e2e     # Playwright E2E suite (auto-starts api + client web servers)

# database (inside server/)
npm run db:migrate   # prisma migrate dev
npm run db:seed      # seed admin user
npm run db:studio    # prisma studio
```
