# Block Recipe

How the harness executes one block. See the design doc
`docs/superpowers/specs/2026-07-22-bulletproof-core-loop-agent-harness-design.md`.

Each human-in-the-loop checkpoint uses Telegram as the control channel: the harness
sends the message, then **blocks waiting for your reply** (checkpoint two-way — it only
polls while waiting, never as a persistent listener). You reply from your phone; the
harness reads the reply and continues, or answers your question and waits again.

1. **Decision gate** — send the block's key product/architecture/pattern decisions and
   `wait` for your reply before building.
2. **Plan (dial)** — full SDD only for novel/risky blocks; a lightweight inline plan otherwise.
3. **Build** — per sub-objective: apply → gates (`pnpm validate`) → commit onto the block
   branch. Gates red → fix. Never skip gates.
4. **Judgment (once)** — run judgment-day before the PR. Fail → fix → re-judge (max 2, then escalate).
5. **PR + report** — open the PR; send the 2-part Telegram summary and `wait` for your reply:
   - `tsx scripts/notify-telegram.ts pr <payload.json>` (report)
   - `tsx scripts/notify-telegram.ts wait` (blocks for your reply)
6. **Retro (Level 1)** — save learnings to engram; append to the playbook.

**On any blocker** (missing key, unreachable dep, hard ambiguity): STOP, send a blocker alert,
and `wait`:
- `tsx scripts/notify-telegram.ts blocker <payload.json>`
- `tsx scripts/notify-telegram.ts wait`

## Report payload (pr)

The `pr` payload is a `PrSummary` (`lib/harness/telegram-notifier.ts`): `block`, `title`,
`headline`, `status` (`green|attention|blocked`), `summary[]`, `impact?`, `decisions[]?`
(rendered only when present), `flow[]?` (visual step flow), `architecture[]`, `files[]`,
`tests?`, `commits[]`, `notes[]?`, `prUrl?`.
