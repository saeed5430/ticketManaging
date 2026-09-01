# Conventions

## UI Stack & Theme

- **shadcn/ui** with the default **Nova** preset (radix style, neutral base color, Lucide icons). Config in `client/components.json`.
- shadcn components live in `client/src/components/ui/` and are added via `npx shadcn@latest add <name>`. Do not heavily hand-edit them; customize in app components instead.
- Theme tokens (light + dark CSS variables) live in `client/src/index.css` (`:root` / `.dark`). Use semantic tokens (`bg-card`, `text-muted-foreground`, `border-border`, `text-destructive`) — avoid raw hex colors like the old `#f5f5f5` / `#ddd` styles.
- Import shadcn components with the alias: `import { Button } from '@/components/ui/button'`.
- App code uses relative imports (`../context/AuthContext`); ui components use `@/lib/utils`.

## Font — Vazirmatn

- Package `vazirmatn` is imported once in `client/src/index.css`: `@import "vazirmatn/Vazirmatn-font-face.css";`
- Applied globally through the Tailwind v4 token:
  ```css
  @theme {
    --font-sans: 'Vazirmatn', 'IRANSans', Tahoma, ...;
  }
  ```
  shadcn's base layer applies it via `html { @apply font-sans }`. No per-component font classes.
- Use weights **Regular (400)**, **Medium (500)** (`font-medium`), **SemiBold (600)** (`font-semibold`) only.
- Do not reintroduce Geist or other display fonts.

## RTL & Persian

- Root document is `<html lang="fa" dir="rtl">` — keep it.
- Prefer logical utilities: `ps-*`/`pe-*`, `ms-*`/`me-*`, `start-*`/`end-*`, `text-start`/`text-right`.
- Latin-only content (e.g. email input) gets explicit `dir="ltr"`.
- Dates are formatted with `toLocaleDateString('fa-IR')`; user-facing numbers/messages are Persian. Preserve this.

## Code Style

- TypeScript everywhere; shared types in `client/src/types/`.
- Server routes validate input with zod before touching Prisma.
- Server state via **TanStack Query**: `useQuery`/`useMutation` in hooks (`useTickets`, `useUsers`); mutations update the cache with `setQueryData` (or `invalidateQueries`). All HTTP goes through **axios** — the shared instance + `request()` helper in `client/src/services/api.ts` (401 → redirect to `/login`, error extraction from `{ error }`, 204 → undefined). Never use raw `fetch` for API calls.
- React state pattern: pages compose hooks (`useAuth`, `useTickets`, `useUsers`) and dumb-ish presentational components.
- Comments: minimal; existing code keeps short explanatory comments for non-obvious logic (error mapping, better-auth behavior).
- Scripts: root `npm run dev|build|typecheck` fans out to workspaces. Server DB tasks run inside `server/`.

## Verification Checklist (before finishing UI/API changes)

1. `npm run typecheck` (all workspaces) passes
2. `npm run build` (client) passes
3. `npm run test` passes (Vitest + React Testing Library component tests, colocated `*.test.tsx`)
4. `npm run test:e2e` passes (Playwright: `e2e/login-page.spec.ts`, `e2e/auth-flows.spec.ts`)
5. Manual check: RTL layout intact, Vazirmatn rendering, Persian digits/dates correct

## Component Testing (Vitest + RTL)

- Runner: Vitest 4 configured inside `client/vite.config.ts` (jsdom, `globals: true`, threads pool); setup in `client/src/test/setup.ts` (jest-dom matchers + auto cleanup).
- Tests are colocated with components: `Foo.test.tsx` next to `Foo.tsx`.
- Mock module boundaries with `vi.mock` (e.g. `../services/api`, `../context/AuthContext`), use real TanStack Query with a fresh `QueryClient({ defaultOptions: { queries: { retry: false } } })` per test.
- Prefer role-based queries (`getByRole('cell'/'columnheader'/'button', { name: '... Persian text ...' })`); Persian labels are asserted verbatim.
