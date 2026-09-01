# Project Structure

```
ticketManaging/
├── MEMORY.md                  # Memory bank index (start here)
├── project-structure.md       # This file
├── architecture.md            # System design & data model
├── conventions.md             # UI/font/RTL/code rules
├── progress.md                # Implemented vs pending
├── project-scope.md           # Original product scope (AI email support vision)
├── techstack.md               # Planned tech stack
├── implementation.md          # Implementation notes
├── package.json               # Root: workspaces + dev/build/typecheck scripts
├── playwright.config.ts       # E2E config: starts API (:3100) + Vite (:5177) web servers
├── tsconfig.base.json         # Shared TS config
├── tsconfig.json              # Root solution-style TS config
│
├── client/                    # React frontend (workspace)
│   ├── index.html             # lang="fa" dir="rtl"
│   ├── vite.config.ts         # react + tailwindcss plugins, @ → src alias, /api proxy → :3001
│   ├── tsconfig.json          # paths: @/* → src/*
│   └── src/
│       ├── main.tsx           # entry: StrictMode > QueryClientProvider > AuthProvider > App
│       ├── App.tsx            # BrowserRouter, routes: /login, /dashboard, /users (protected)
│       ├── index.css          # Tailwind v4 theme, shadcn CSS vars, Vazirmatn @font-face
│       ├── components/
│       │   ├── Navbar.tsx     # Top bar (brand, role label, logout)
│       │   ├── TicketForm.tsx # Create/edit ticket form (Card/Input/Textarea/Select)
│       │   ├── TicketTable.tsx# Tickets list (Table + Badge)
│       │   ├── UserTable.tsx  # Users list (Table + Badge) — admin only
│       │   │   └── UserTable.test.tsx # Vitest + RTL component tests (4)
│       │   └── ui/            # shadcn components (generated — do not hand-edit heavily)
│       │       ├── alert.tsx  ├── badge.tsx   ├── button.tsx  ├── card.tsx
│       │       ├── input.tsx  ├── label.tsx   ├── select.tsx  ├── table.tsx
│       │       └── textarea.tsx
│       ├── context/
│       │   └── AuthContext.tsx# Session state, signIn/signOut via better-auth client
│       ├── hooks/
│       │   ├── useTickets.ts  # Ticket CRUD via TanStack Query (useQuery + useMutation)
│       │   └── useUsers.ts    # Users list via TanStack Query, enabled for admins only
│       ├── lib/
│       │   ├── auth.ts        # better-auth react client
│       │   └── utils.ts       # cn() class merger
│       ├── pages/
│       │   ├── LoginPage.tsx  # Login card (react-hook-form + shadcn)
│       │   ├── DashboardPage.tsx # Ticket management screen
│       │   └── UsersPage.tsx  # Users management screen (admin only, back button → /dashboard)
│       │       └── UsersPage.test.tsx # Vitest + RTL component tests (8)
│       ├── routes/
│       │   └── ProtectedRoute.tsx # Redirects to /login when no session
│       ├── services/
│       │   └── api.ts         # axios instance + request helper for /api/tickets, /api/users
│       ├── test/
│       │   └── setup.ts       # Vitest setup: jest-dom matchers, auto cleanup
│       └── types/
│           ├── ticket.ts      # Ticket, CreateTicketInput, UpdateTicketInput
│           └── user.ts        # User
│
├── server/                    # Express backend (workspace)
│   ├── package.json           # scripts: dev, build, db:migrate/seed/studio
│   ├── prisma.config.ts
│   ├── .env                   # DATABASE_URL etc. (never commit secrets)
│   ├── prisma/
│   │   ├── schema.prisma      # Ticket, User, Session, Account, Verification + enums
│   │   ├── seed.ts            # Creates admin user
│   │   └── migrations/        # init, add_better_auth, account_issuer, add_user_role
│   └── src/
│       ├── index.ts           # Express app: CORS, better-auth mount, /api/tickets, /api/users, health
│       ├── auth.ts            # better-auth config (Prisma adapter, email/password)
│       ├── db.ts              # PrismaClient singleton
│       ├── middleware/
│       │   └── auth.ts        # requireAuth + requireRole middlewares
│       ├── routes/
│       │   ├── tickets.ts     # CRUD endpoints with zod validation
│       │   └── users.ts       # GET /api/users — admin only (requireRole)
│       └── generated/prisma/  # Generated Prisma client (do not edit)
│
├── e2e/                        # Playwright E2E tests (npm run test:e2e; config: playwright.config.ts at root)
│   ├── global-setup.ts         # creates helpdesk_test DB, prisma db push, seeds admin
│   ├── test-env.ts             # ports (api 3100 / app 5177), DB URL, seeded admin creds
│   ├── helpers.ts              # shared locators, Persian constants, loginViaUi()
│   ├── login-page.spec.ts      # 26 tests: render/validation/a11y/keyboard
│   ├── auth-flows.spec.ts      # 27 tests: sign-in/out, guards, fault injection, security
│   └── tsconfig.json
│
└── node_modules/              # Hoisted workspace deps
```

## Notes

- `client/src/components/ui/*` is managed by the shadcn CLI (`npx shadcn@latest add <component>`); customization happens in app components, not in these files.
- `server/src/generated/**` and `dist/`, `node_modules/` are generated artifacts.
- The Vite dev proxy (`/api` → `http://localhost:3001`) means the client never needs the server origin; better-auth client uses relative `baseURL: ''`.
