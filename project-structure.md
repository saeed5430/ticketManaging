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
├── tsconfig.base.json         # Shared TS config
├── tsconfig.json              # Root solution-style TS config
│
├── client/                    # React frontend (workspace)
│   ├── index.html             # lang="fa" dir="rtl"
│   ├── vite.config.ts         # react + tailwindcss plugins, @ → src alias, /api proxy → :3001
│   ├── tsconfig.json          # paths: @/* → src/*
│   └── src/
│       ├── main.tsx           # entry: StrictMode > AuthProvider > App
│       ├── App.tsx            # BrowserRouter, routes: /login, /dashboard (protected)
│       ├── index.css          # Tailwind v4 theme, shadcn CSS vars, Vazirmatn @font-face
│       ├── components/
│       │   ├── Navbar.tsx     # Top bar (brand, role label, logout)
│       │   ├── TicketForm.tsx # Create/edit ticket form (Card/Input/Textarea/Select)
│       │   ├── TicketTable.tsx# Tickets list (Table + Badge)
│       │   └── ui/            # shadcn components (generated — do not hand-edit heavily)
│       │       ├── alert.tsx  ├── badge.tsx   ├── button.tsx  ├── card.tsx
│       │       ├── input.tsx  ├── label.tsx   ├── select.tsx  ├── table.tsx
│       │       └── textarea.tsx
│       ├── context/
│       │   └── AuthContext.tsx# Session state, signIn/signOut via better-auth client
│       ├── hooks/
│       │   └── useTickets.ts  # Ticket CRUD state management
│       ├── lib/
│       │   ├── auth.ts        # better-auth react client
│       │   └── utils.ts       # cn() class merger
│       ├── pages/
│       │   ├── LoginPage.tsx  # Login card (react-hook-form + shadcn)
│       │   └── DashboardPage.tsx # Ticket management screen
│       ├── routes/
│       │   └── ProtectedRoute.tsx # Redirects to /login when no session
│       ├── services/
│       │   └── api.ts         # fetch wrapper for /api/tickets
│       └── types/
│           └── ticket.ts      # Ticket, CreateTicketInput, UpdateTicketInput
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
│       ├── index.ts           # Express app: CORS, better-auth mount, /api/tickets, health
│       ├── auth.ts            # better-auth config (Prisma adapter, email/password)
│       ├── db.ts              # PrismaClient singleton
│       ├── routes/
│       │   └── tickets.ts     # CRUD endpoints with zod validation
│       └── generated/prisma/  # Generated Prisma client (do not edit)
│
└── node_modules/              # Hoisted workspace deps
```

## Notes

- `client/src/components/ui/*` is managed by the shadcn CLI (`npx shadcn@latest add <component>`); customization happens in app components, not in these files.
- `server/src/generated/**` and `dist/`, `node_modules/` are generated artifacts.
- The Vite dev proxy (`/api` → `http://localhost:3001`) means the client never needs the server origin; better-auth client uses relative `baseURL: ''`.
