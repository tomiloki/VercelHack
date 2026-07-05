# HabitQuest

HabitQuest is a hackathon MVP for a conversational wellbeing companion. The core idea is simple: instead of forcing users into a rigid habit tracker, the app lets them talk to an AI coach, create a realistic daily plan, complete positive activities, earn points, and unlock personal rewards.

This repository is intentionally scoped as a product demo, not a clinical or medical tool.

## Demo

Public demo: **coming soon**.

The project is being prepared for a Vercel deployment with Supabase-backed persistence. Until the live deployment is available, the repository, docs, migrations, and tests are the main technical evidence.

## What it demonstrates

- Next.js App Router application with authenticated user flow.
- Supabase Auth and Postgres persistence.
- AI agent loop built around domain tools instead of UI-only state.
- Conversational onboarding, daily planning, check-ins, completions, wallet and rewards.
- Companion dashboard that reflects the same domain state as the chat experience.
- Tests for agent behavior, tools, onboarding and chat UI flows.

## Portfolio highlights

- **Conversation-first product design:** the agent is the primary interface; the dashboard is a companion view, not the source of truth.
- **Real domain tools:** planning, check-ins, completions, wallet and rewards are executed through typed tools instead of being UI-only interactions.
- **Supabase-backed architecture:** Auth, Postgres migrations and RLS define persistent product state.
- **Responsible AI framing:** the assistant avoids medical claims and focuses on behavioral wellbeing.
- **Tested core loop:** scripted tests cover the agent/tool behavior that matters for the demo.

## Product loop

```text
Conversational onboarding
  -> daily plan
  -> check-ins
  -> completed activities
  -> points wallet
  -> personal rewards
```

## Stack

- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, shadcn/ui
- **AI:** Vercel AI SDK, structured tools, streaming chat UI
- **Backend:** Next.js Route Handlers, Supabase Auth, Supabase Postgres
- **Testing:** Node test runner, TSX, scripted agent/tool scenarios
- **Deploy:** Vercel

## Current status

HabitQuest is in MVP/hackathon state. The product architecture, domain model, agent tools and demo script are documented, and the implementation contains the main app surfaces and test coverage for the core AI/domain flows.

The public deployment may require configured environment variables for Supabase and AI provider access. If the live demo is unavailable, review the docs and source code as the primary technical evidence.

### Product maturity note

The current implementation is a solid demo of the main loop, but it is not presented as a finished consumer product. The strongest next product iteration is to reduce friction even further: help the user move from "I do not know what to do right now" to a short, realistic set of actions in a few seconds.

Known product questions:

- Are points the clearest reward mechanic, or should rewards unlock through more legible rules?
- Should the user browse activities, or should the agent curate a short menu automatically?
- How proactive should the daily ritual be when the user opens the app?
- What is the minimum useful mobile experience for a public demo?

## Documentation

- [`docs/product.md`](docs/product.md) - product vision and scope
- [`docs/domain-model.md`](docs/domain-model.md) - entities and business rules
- [`docs/architecture.md`](docs/architecture.md) - technical architecture
- [`docs/demo-script.md`](docs/demo-script.md) - hackathon demo flow
- [`docs/backlog.md`](docs/backlog.md) - MVP execution plan
- [`docs/product-roadmap.md`](docs/product-roadmap.md) - product maturity assessment and next direction

## Local setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Required environment variables are documented in `.env.example` and `docs/architecture.md`.

## Validation

Run the relevant checks before publishing changes:

```bash
pnpm lint
pnpm typecheck
pnpm test:ai
```

Or run the local validation bundle:

```bash
pnpm validate
```

Supabase integration tests require a configured Supabase environment:

```bash
pnpm test:supabase
```

## Responsible framing

HabitQuest focuses on behavioral wellbeing, planning and personal rewards. It does not provide medical diagnosis, treatment, clinical mental health advice or guaranteed health outcomes.

## Deployment notes

For a public Vercel demo, configure the environment variables from `.env.example` in the Vercel project settings. Keep server-only values out of any `NEXT_PUBLIC_*` variable.
