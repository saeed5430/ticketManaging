# Progress

Last updated: 2026-08-25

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
- [ ] Role-based access control in API (currently role exists but endpoints don't check it)
- [ ] Ticket detail view / pagination / search & filters
- [ ] Dark mode toggle (variables exist, no switcher yet)
- [ ] Tests (none currently)
- [ ] Lint setup: eslint scripts exist in package.json but eslint is not installed
- [ ] Docker containerization

## Known Notes

- Client build bundles all Vazirmatn weights (~50 KB each woff2); browsers only fetch weights actually used.
- better-auth does not reject failed sign-in — `AuthContext.signIn` throws manually so LoginPage shows the error box.
- Vite may bump dev port when 5173 is busy; server CORS already allows any localhost port in dev.
