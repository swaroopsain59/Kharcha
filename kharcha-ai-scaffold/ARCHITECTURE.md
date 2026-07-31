# Kharcha AI — Architecture

## Folder structure

```
kharcha-ai/
├── supabase/
│   ├── migrations/           # SQL schema, RLS, triggers (source of truth for data model)
│   └── functions/            # Edge Functions — where service_role AI writes happen
├── src/
│   ├── app/
│   │   ├── (auth)/           # /login — public route group, no shared chrome
│   │   ├── (dashboard)/      # /dashboard, /expenses, /income, /analytics,
│   │   │                     # /coach, /goals, /notifications, /reports,
│   │   │                     # /settings, /subscription, /profile
│   │   │                     # — shares one layout.tsx (sidebar + topbar),
│   │   │                     # gated by middleware.ts
│   │   ├── (admin)/          # /admin — separate layout, separate auth check
│   │   └── api/               # Route Handlers, grouped by domain:
│   │       ├── ai/chat, ai/insights, ai/health-score,
│   │       │   ai/receipts/parse, ai/voice/parse
│   │       ├── expenses, income, goals
│   │       └── webhooks/stripe
│   ├── components/
│   │   ├── ui/                # Primitive, unopinionated (Button, Card, Input) — shadcn-based
│   │   ├── dashboard/ ...     # Screen-specific components, one folder per screen
│   │   ├── shared/             # Cross-screen composites (TransactionRow, CategoryBadge)
│   │   └── charts/             # Recharts wrappers with Kharcha styling baked in
│   ├── lib/
│   │   ├── supabase/           # client.ts (browser), server.ts (SSR + service role)
│   │   ├── ai/                 # Nova Intelligence: prompts/, model client, response schemas
│   │   ├── validations/        # Zod schemas — the single source of truth for input shape,
│   │   │                       # shared between React Hook Form and Route Handlers
│   │   ├── hooks/               # React Query hooks (useExpenses, useHealthScore, ...)
│   │   └── utils/
│   ├── server/
│   │   ├── repositories/       # One per table — ONLY place raw Supabase queries live
│   │   └── services/            # Business logic, composes repositories
│   │                             # (e.g. HealthScoreService, InsightsEngine, GoalPlanner)
│   ├── types/                   # database.types.ts (generated), domain types
│   └── middleware.ts            # Session refresh + route protection
```

## Why this shape

**Screens never talk to Supabase directly.**
`app/(dashboard)/expenses/page.tsx` calls a hook in `lib/hooks`, which calls
a Route Handler in `app/api/expenses`, which calls a repository in
`server/repositories`. This looks like more ceremony than `supabase.from()`
inline in a component — it is, deliberately. It means: RLS is the security
floor, but validation (Zod), business rules (services), and query shape
(repositories) all have exactly one home each. When "add a transport
budget alert" touches five screens, it's a one-file change in
`server/services`, not five copy-pasted queries drifting apart.

**AI logic lives in `lib/ai` + `server/services`, not inside components.**
`lib/ai/prompts/*.ts` holds the actual prompt templates (versioned,
testable, diffable in code review). `server/services/HealthScoreService.ts`
etc. own *when* to call the model, *what* data to feed it, and *how* to
cache the result. Components only ever render what a service already
computed — no component should be making an LLM call itself.

**Two Supabase clients, deliberately not interchangeable.**
`lib/supabase/client.ts` (anon key, browser) and `lib/supabase/server.ts`
(session-aware server client + a separate `createServiceRoleClient`). The
service-role client is confined to `server/services` — it's the only thing
allowed to write `financial_health_scores`, `ai_insights`, and `ai_reports`,
matching the RLS policies in the migration. This makes "can the client
forge an AI insight" structurally impossible, not just discouraged.

**Route groups `(auth)`, `(dashboard)`, `(admin)` = three different shells.**
Each gets its own `layout.tsx` (no sidebar on login, full nav on dashboard,
different nav entirely on admin) without affecting the URL path — `/login`
stays `/login`, not `/auth/login`.

## Next module

With this scaffold in place, `server/services/HealthScoreService.ts` and
`lib/ai/prompts/*` (Nova Intelligence core) are next — every dashboard
widget depends on their output shape.
