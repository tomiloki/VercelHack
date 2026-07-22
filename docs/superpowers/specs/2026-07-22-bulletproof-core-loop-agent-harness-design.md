# Design — Bulletproof Core Loop + Self-Improving Agent Harness

**Date:** 2026-07-22
**Status:** Approved (design phase)
**Branch:** `agent/bulletproof-core-loop`

## 1. Context

HabitQuest is a conversation-first wellbeing coach where **the agent is the product** and the
dashboard is a companion view. The MVP loop (onboarding → daily plan → check-in adaptation →
completion → conscious-permission unlock) works and is backed by Supabase (Auth + Postgres + RLS),
the Vercel AI SDK (`ToolLoopAgent`), and a typed domain service.

This design covers two intertwined but **separate** tracks:

- **Track A — The product:** make the core loop *bulletproof* (the chosen objective).
- **Track B — The machine:** an autonomous, loopable, self-improving development harness that
  pursues an *objective* (not a task), takes as many turns as needed to leave the work clean, and
  improves itself under human-gated guardrails.

The key architectural decision: **Track B is an orchestration layer over tooling that is already
installed** (SDD orchestrator, judgment-day, engram memory, issue-creation, branch-pr). We are not
building an agent framework from scratch — we are wiring existing pieces into a bounded loop with a
machine-checkable stopping condition.

## 2. The Objective and its Definition of Done

**Objective:** *Core loop a prueba de balas* — the core agent loop is bulletproof.

Chosen because it is **measurable**: tests, coverage, and observable behavior give the loop an
objective stopping condition instead of an opinion.

**Definition of Done (the "clean" bar).** The core loop is bulletproof when **all** of the following
hold:

1. Every agent path — `get_profile_context`, `completeOnboarding`, `generateDailyPlan`,
   `logCheckIn` (+ adaptation), `completePlanItem` (+ unlock recalculation), `redeemReward`,
   `getTodaySummary`, `updatePreferences` — has: a domain happy-path test, an error-path test, and
   an agent-level contract test (right tool for the right intent, prompt rules respected).
2. Coverage over `lib/ai/` is above a defined threshold, **enforced by `pnpm validate`**.
3. Structured observability exists on the agent tool-loop (tool calls, inputs/outputs, timing) with
   a way to inspect a single run.
4. `pnpm test:supabase` is green against the live Supabase project (auth/RLS/schema).
5. The legacy-points drop migration (`20260722000000`) is applied to the live DB and validated.

## 3. Decisions (locked)

| Decision | Choice | Rationale |
| --- | --- | --- |
| Objective | Bulletproof core loop | Measurable; gives the loop an objective stop condition. |
| Self-improvement scope | **Level 1 now** — learnings to engram + a versioned playbook; the harness improves its knowledge and process, not its own code. **Level 2** (editing its own skills/subagents/hooks) is **deferred** until there is evidence it is needed — it is the most complex/costly piece and buys little for a portfolio objective. | YAGNI. Level 1 is real self-improvement without the drift risk or token cost of self-modification. |
| Unit of work | **Block**, not issue. A block is a coherent, sizeable chunk of the project (bigger than an issue) that shares one decision context and delivers one reviewable increment. Issues are too granular to be the human-interaction unit. | The human is engaged per block, not per micro-task. |
| Integration model | **One branch + one PR per block** (not per issue). The block's branch accumulates one commit per internal sub-objective; the human merges the whole block at once. | The user reviews a block end-to-end; still git-tracked, reversible, never direct to `main`. |
| Human-in-the-loop | **Pre-block:** the harness asks the important product/architecture/pattern decisions before building; the human answers, then it proceeds. **On blocker:** stop + notify + human decides. **Post-PR:** Telegram summary; human reviews and merges. | Human decides pre-implementation, reviews post-implementation. |
| Notifications | **Dedicated Telegram bot + hook notifier** (`scripts/notify-telegram`), separate from the product bot. Fires on PR-opened and on blocker-escalation. | Headless, decoupled from product code. |
| Product-change gate | Branch + PR, human merges. | Autonomy is earned with a track record. |

## 4. Track B — The Machine

### 4.1 Architecture

The harness is an **orchestration layer**. It consumes an **objective** (with a Definition of Done)
and drives existing tooling in a bounded loop:

- **Planning:** SDD as a **dial** — full `sdd-explore → propose → spec → tasks` only for
  novel/risky blocks; a lightweight inline plan for well-understood ones. Lean is the default.
- **Implementation:** `sdd-apply` via subagents, working on the block branch.
- **Gates (per sub-objective, cheap):** `pnpm typecheck`, `pnpm lint`, `pnpm test:ai`, and
  `pnpm test:supabase` when the change touches DB/auth/RLS.
- **Adversarial review (once per block, before the PR):** `judgment-day` (dual blind judges,
  synthesize, fix, re-judge).
- **Integration:** `branch-pr`, one branch + one PR per block.
- **Memory / self-improvement (Level 1):** engram (persistent) + a versioned playbook.

### 4.2 The per-block loop

```
OBJECTIVE → decomposed into BLOCKS (see the project plan)
   │
   └─▶ For each BLOCK, on the block branch (no per-sub-objective worktrees):
         │
         ├─ 0. DECISION GATE (pre-implementation)   ◀── human decides
         │        surface the block's important product/architecture/pattern
         │        decisions → ASK the human → wait for answers → proceed
         │
         ├─ 1. PLAN (ceremony DIAL)
         │        novel/risky block → full SDD (explore → propose → spec → tasks)
         │        well-understood block → lightweight inline plan. Lean is the default.
         │
         ├─ 2. BUILD (repeat per sub-objective until the block's DoD is met):
         │        ├─ apply (subagent implements)
         │        ├─ GATES → typecheck + lint + test:ai (+ test:supabase if DB touched)
         │        │            └─ red? → fix   ◀── "takes all the turns it needs" (cheap gates)
         │        └─ conventional commit onto the block branch, with evidence
         │
         ├─ 3. JUDGMENT (once per block, before the PR)   ◀── the expensive review, run ONCE
         │        judgment-day (dual adversarial review)
         │           └─ fail? → fix → re-judge (max 2, then ESCALATE)
         │
         ├─ 4. PR + REPORT (post-implementation)     ◀── human reviews
         │        open the PR → Telegram summary (architecture decisions, product
         │        decisions, design patterns used, important notes) → human reviews + merges
         │
         └─ 5. RETRO (Level 1 self-improvement):
                  ├─ save learnings to engram
                  └─ update the playbook (AGENTS.md / standards checklist)
                  (Level 2 — the harness editing its own skills/subagents/hooks — is
                   DEFERRED until there is evidence it is needed; see §3.)

   ⚠ ON ANY BLOCKER at any step (missing API key, unreachable dependency, hard
     ambiguity) → STOP → Telegram message describing the blocker → human decides:
     "I'll handle it" or "continue another way". The loop does not guess past a blocker.
```

### 4.3 Guardrails (what makes it safe, not hype)

1. **Bounded, not infinite.** Each block has a turn/token budget. If judgment-day fails twice (it
   runs once per block), or a gate cannot go green within budget, the loop **escalates to the human**
   with a concrete report instead of thrashing. Autonomy ≠ stubbornness.
2. **Memory is the self-improvement.** Every run **starts** by recalling prior retros from engram, so
   the next block begins smarter than the last. This is the "improves itself" mechanism (Level 1) —
   versioned, reviewable, drift-free.
3. **Everything on the block branch, never direct to `main`.** There is always a clean point to
   return to. No per-sub-objective worktrees — sequential work on the one branch keeps it simple and
   avoids litter.

### 4.4 Escalation contract

The loop **stops and notifies the human via Telegram** when any of:

- judgment-day fails 2 iterations on the same block,
- a gate (typecheck/lint/tests/coverage) cannot be made green within the block's budget,
- a change requires a decision outside the block's scope (e.g., a product-direction call),
- a required external dependency is missing or broken (e.g., live Supabase unreachable, missing
  API key, invalid token).

On escalation the human replies with a decision: **handle it themselves**, or **let the harness
continue another way** (with guidance). The loop never guesses past a blocker.

### 4.5 The Telegram notifier

A small, dedicated notifier — **separate from the product's Telegram adapter** — lets the harness
push messages to the developer.

- **Component:** `scripts/notify-telegram` (a thin script that POSTs to the Telegram Bot API
  `sendMessage`). Invoked by the harness, and optionally wired to a Claude Code hook so
  PR-open / Stop events fire automatically.
- **Config (in `.env.local`, never committed):**
  - `TELEGRAM_REPORT_BOT_TOKEN` — from a **dedicated** @BotFather bot for dev notifications
    (separate from the product's `TELEGRAM_BOT_TOKEN`).
  - `TELEGRAM_REPORT_CHAT_ID` — the developer's chat id (obtained by sending `/start` to the bot
    and reading `getUpdates`).
- **Two message types:**
  1. **PR summary** (post-implementation): architecture decisions, product decisions, design
     patterns used, important notes, links to the PR.
  2. **Blocker alert** (mid-loop): what blocked, where, and the options for the human's decision.
- **Guardrail:** if the notifier config is absent, the harness degrades gracefully to a terminal
  message rather than failing the run — but a PR/blocker without a delivered notification is itself
  reported at the top of the next human interaction.

## 5. Track A — Backlog for "Bulletproof Core Loop"

"Bulletproof core loop" is **one block**. The rows below are its internal sub-objectives (the
harness plans them via SDD; the human is engaged at the block's decision gate and at the PR, not per
row). Ordered. YAGNI applied: feature work that is not *bulletproofing* is explicitly out of scope.

| # | Sub-objective | Why it is "bulletproof" |
| --- | --- | --- |
| **0** | **Housekeeping** — reconcile issues #25–#30 (several are already implemented → close; rewrite the rest), clean junk under `.claude/worktrees/`, and commit the already-validated legacy-points drop work. | Start from an honest state. Don't plan on top of a lie. |
| **1** | **Apply + validate the points-drop migration** (`20260722000000`) against live Supabase → `test:supabase` green. | Carryover P0. Schema must match code in the real DB. |
| **2** | **Wire coverage into `pnpm validate`** with a threshold. | Makes "done" machine-checkable. Without it, "clean" is opinion. |
| **3** | **Domain-service full coverage** — all 8 operations, happy + error paths (`unauthorized`, `not_found`, `conflict`, `invalid_input`, `persistence_error`). | The product's brain. This is where "bulletproof" lives. |
| **4** | **Agent contract tests** — the agent calls the correct tool per intent and respects prompt rules (no invented data, answers from tool results). | The agent *is* the product; routing must be blindado. |
| **5** | **Loop edge-case hardening** — no active plan, no activities, double-complete, redeem-locked, check-in without plan → always a structured error. | Edge paths are where a live demo breaks. |
| **6** | **Observability** — structured logging/tracing on the tool-loop + single-run inspection. | You cannot call "bulletproof" something you cannot see run. |

**Out of scope (deliberately):** the 50-template curated activity library and the menu-picker with
filters/diversification (issues #26/#28). That is product *expansion*, not *bulletproofing* — a
future objective.

## 6. How this maps to installed tooling

| Need | Installed capability |
| --- | --- |
| Decompose objective → issues | `issue-creation` (issue-first enforcement) |
| Plan a change | SDD: `sdd-explore`, `sdd-propose`, `sdd-spec`, `sdd-design`, `sdd-tasks` |
| Implement | `sdd-apply` + subagents, on the block branch |
| Verify behavior | `pnpm typecheck` / `lint` / `test:ai` / `test:supabase` |
| Adversarial quality gate | `judgment-day` |
| Open/land the PR | `branch-pr` |
| Persist learnings across runs | engram (`mem_save` / `mem_search` / retros) |
| Self-improvement (Level 1) | engram learnings + versioned playbook (AGENTS.md / standards). Level 2 self-editing deferred. |
| Notify the developer (PR / blocker) | `scripts/notify-telegram` + dedicated bot (section 4.5) |

## 7. Non-goals

- No auto-merge to `main` (human gate at integration).
- No ungated self-modification of the harness.
- No product feature expansion under this objective (library/templates deferred).
- No WhatsApp channel (explicitly dropped by the product owner).

## 8. Human setup prerequisites

Before the harness can run headless with full human-in-the-loop:

- Create a **dedicated** Telegram bot via @BotFather → `TELEGRAM_REPORT_BOT_TOKEN`.
- Send `/start` to that bot, then obtain `TELEGRAM_REPORT_CHAT_ID`.
- Put both in `.env.local` (never committed).

## 9. Open questions for spec review

- Exact coverage threshold for `lib/ai/` (start conservative, e.g., 80% lines, and ratchet up?).
- Turn/token budget per **block** before escalation.

Resolved: observability is **structured console logs** for local dev (no persisted Supabase run
record — that was over-engineering for a portfolio objective).
