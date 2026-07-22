# HabitQuest Architecture

## Product architecture

HabitQuest is conversation-first:

- the agent is the product;
- the dashboard is a companion view;
- Supabase is the source of truth;
- local UI state must not define persistence.

```mermaid
flowchart TD
  User[User] --> Web[Next.js App Router]
  Web --> Agent[HabitQuest agent]
  Agent --> Tools[Typed domain tools]
  Tools --> Domain[Domain service]
  Domain --> Supabase[(Supabase Auth + Postgres + RLS)]
  Web --> Dashboard[Companion dashboard]
  Dashboard --> Supabase
```

## Main layers

### UI

- Auth card
- Short onboarding
- Chat panel
- Dashboard
- Activity cards
- Progress/permission panel

### Agent

The agent uses typed tools for:

- onboarding;
- daily planning;
- check-ins;
- completing plan items;
- redeeming conscious permissions;
- reading today's summary.

### Domain service

`lib/ai/habitquest-domain-service.ts` owns product rules. UI and tools should go through this layer instead of duplicating persistence logic.

### Database

Supabase stores profiles, goals, activities, daily plans, plan items, check-ins, completions, rewards, reward unlock rules, and reward redemptions.

Legacy columns for the earlier points wallet still exist for migration compatibility. The current product contract does not expose points to users.

## Validation strategy

- `pnpm typecheck` for contracts.
- `pnpm lint` for code quality.
- `pnpm test` for agent, tool, onboarding, bot, and fallback behavior.
- `npm run test:supabase` when touching auth/RLS/live Supabase behavior.

Do not use build as a substitute for behavior tests.
