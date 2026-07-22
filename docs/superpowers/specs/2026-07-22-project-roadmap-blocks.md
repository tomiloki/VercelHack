# Project Roadmap — Blocks (B0–B6)

**Date:** 2026-07-22
**Status:** Draft for review
**Companion:** `2026-07-22-bulletproof-core-loop-agent-harness-design.md`

## Framing (read this first)

**The objective is HabitQuest as a portfolio product** — a full, polished, self-explanatory demo
worth showing. That is the north star that every block serves.

The **harness is the vehicle**, not the product: it is how we build HabitQuest well and repeatably.
As a **byproduct**, each block yields a learning about the harness (what kind of work it just proved
it can do); we capture those learnings so the machine can be **standardized and documented later**
(see B7). The harness earns its keep by shipping the product — it is not an end in itself.

All of B1–B6 are **core** for the portfolio product (owner's call). B0 (harness) is a lean vehicle;
B7 (harness writeup) is a closing byproduct.

Each block records: **Objective**, **Definition of Done (DoD)**, **Harness learning (byproduct)**,
and **Key pre-block decisions** (the questions the harness surfaces to the human at the block's
decision gate — enumerated here, *answered when the block starts*, not now).

## Sequencing at a glance

Order chosen for portfolio value + dependencies: get the agent solid, get it **live early**, then
enrich it, then broaden it. B6 is last (heaviest, least portfolio-critical, but core per owner).

| Order | Block | Portfolio value | Harness learning (byproduct) |
| --- | --- | --- | --- |
| 1 | **B0** | Vehicle to build the rest well | The machine building itself |
| 2 | **B1** | The agent works flawlessly (credibility) | Core dev loop: tests, coverage, refactor, review |
| 3 | **B2** | A live, self-explanatory demo to show | Deploy/ops + browser verification + secrets |
| 4 | **B4** | Richer, more impressive plans | Data/content seeding + pure-algorithm TDD |
| 5 | **B5** | The coach feels smart (wow factor) | LLM/prompt engineering + eval-driven development |
| 6 | **B3** | "Multi-channel" bullet on the demo | Greenfield subsystem + external integration |
| 7 | **B6** | Depth story: behavior over time | Schema evolution + analytics/instrumentation |

**B2 is deployed early (order 3) and continuously re-deployed** as B4/B5/B3/B6 land — there is always
a live demo, and each later block ships to it.

---

## B0 · Harness infrastructure (bootstrap, semi-manual)

**Objective:** Assemble the human-gated, loopable harness from installed tooling (SDD, judgment-day,
engram, branch-pr) plus new pieces, so B1+ can run with the full human-in-the-loop.

**Note — bootstrap:** B0 is built **semi-manually** (Claude Code + human), because the harness that
would build it does not exist yet. From B1 onward the harness drives the work.

**DoD:**

- `scripts/notify-telegram` delivers both message types (PR summary, blocker alert) to the dev's
  Telegram.
- Claude Code hooks (or documented script calls) fire the notifier on PR-open and on blocker/Stop.
- A coverage tool is wired into `pnpm validate` with a threshold.
- A versioned **playbook** exists (an `AGENTS.md` section or a standards checklist) that retros
  update.
- The per-block **recipe** (decision gate → plan → apply → gates → judgment → commit → PR+report →
  retro) is documented and runnable.

**Harness learning (byproduct):** the machine building and improving itself (foundational).

**Key pre-block decisions:** notifier message format/verbosity; which events notify; hook mechanism
(`settings.json` hooks vs explicit script calls); coverage tool (`node --test` coverage vs c8);
playbook location and shape.

**Out of scope:** automated Level-2 self-modification (starts as a manual, human-approved step;
automate later once trust is established).

---

## B1 · Bulletproof core loop

**Objective:** The core agent loop is bulletproof. (Fully specified in the companion design doc.)

**DoD:** every agent path has domain happy + error + agent-contract tests; coverage over `lib/ai/`
above threshold, enforced by `validate`; observability on the tool-loop; `test:supabase` green on
live DB; points-drop migration applied + validated. See companion doc §2.

**Harness learning (byproduct):** the core dev loop — test authoring, coverage, safe refactor,
error-path hardening, adversarial review. This is the harness's first real autonomous block.

**Key pre-block decisions:** coverage threshold for `lib/ai/` (start ~80%?); turn/token budget per
block before escalation. (Observability resolved: structured console logs, not a persisted run
record.)

**Internal sub-objectives:** see companion doc §5 (B0-housekeeping through observability).

---

## B2 · Public Vercel demo

**Objective:** A stranger completes the full loop on a stable public Vercel deploy without any
explanation.

**DoD:** deployed to Vercel with env/secrets configured; empty states everywhere; a browser smoke
test drives the full loop (onboarding → plan → complete → unlock → check-in) with no console errors;
mobile-first verified.

**Harness learning (byproduct):** deploy/ops work + **browser-based verification** (the preview
tools) + secret handling. Proves the harness can do more than write code.

**Key pre-block decisions:** Vercel project/team + domain; anonymous-demo reset strategy (fresh
state per visitor?); the canonical "demo happy path" script; analytics on/off for the demo.

---

## B3 · Telegram product channel (outbound)

**Objective:** A real user chats with the HabitQuest coach from Telegram, end-to-end.

**DoD:** outbound `sendMessage` implemented in the bot adapter (today it only receives); webhook
registered; conversation threads persist across messages; the full loop works over Telegram; tests
cover the outbound path.

**Harness learning (byproduct):** building a **new subsystem with an external integration** and
handling real blockers (webhook setup, token, rate limits). Proves the harness on greenfield feature
work with external dependencies.

**Key pre-block decisions:** product Telegram bot token (separate from the notifier bot); webhook
hosting (Vercel function); how a Telegram user maps to onboarding/profile; rate-limit handling.

**Out of scope:** WhatsApp (explicitly dropped by the product owner).

---

## B4 · Activity library

**Objective:** A curated library of ~50 activity templates plus a pure menu-picker with filters and
diversification drives plan generation.

**DoD:** templates seeded via migration; a pure picker function with filters + category
diversification, fully unit-tested; `generateDailyPlan` consumes it; reconciles issues #25–#28.

**Harness learning (byproduct):** data/content seeding + **pure-function algorithm design under
TDD** on a self-contained, well-bounded unit.

**Key pre-block decisions:** template taxonomy/categories; diversification rules (avoid repetition,
spread categories); how user goals map to template subsets.

---

## B5 · Personalization

**Objective:** Better intent extraction from free-text onboarding, and more context-aware plan
sequencing.

**DoD:** structured intent extraction from free text; plan sequencing that considers user context
and recent history; an **eval harness** that measures extraction quality against a golden set.

**Harness learning (byproduct):** LLM/prompt engineering + **eval-driven development** on the AI
layer itself. Proves the harness can work on the agent/prompt layer with objective evals, not just
deterministic tests.

**Key pre-block decisions:** eval methodology (golden set vs LLM-judge); personalization vs privacy
trade-off; model choice for extraction.

---

## B6 · Multi-day retention

*Sequenced last: heaviest block and least portfolio-critical, but kept as core by the owner. First
candidate to cut if time gets tight.*

**Objective:** Model and measure whether conscious permissions drive healthier behavior across
multiple days — the product's central open question.

**DoD:** streak/history modeling in the schema; multi-day state in the loop; a measurement surface
that makes the open question answerable with data.

**Harness learning (byproduct):** **schema evolution** (migrations) + analytics/instrumentation +
longer-horizon state. Proves the harness on data modeling and measurement work.

**Key pre-block decisions:** what metrics define "healthier behavior"; analytics sink; privacy of
behavioral data; how much is product-analytics vs user-facing.

---

## B7 · Harness writeup (closing byproduct)

*Not core to the product; the "documentación interesante" payoff at the end.*

**Objective:** Turn the learnings captured across B0–B6 into a documented, standardizable account of
the harness — how the loop, the human-in-the-loop gates, and the self-improvement worked in
practice, with the evidence (escalations per block, retros, playbook evolution).

**DoD:** a writeup that a future project could follow to reuse the harness; the notifier, hooks, and
playbook identified as the extractable core. Actual extraction into a standalone kit is left open.

**Why last:** the harness has to earn its story by shipping the product first. This is the payoff,
not the plan.

## Definition of Done for the whole roadmap

The roadmap is "done" when **HabitQuest is a complete, polished, self-explanatory portfolio demo**:
B1–B6 merged, the live Vercel demo lets a stranger complete the full experience without explanation,
and the product reads as intentional and finished. Secondary signal (byproduct): the harness
required progressively less human intervention per block — evidence for the B7 writeup that the
machine improved itself.
