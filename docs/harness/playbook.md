# Harness Playbook

Living standards the harness follows and updates at each block's retro. Append; don't rewrite history.

## Standards
- Verify before asserting; tests are the evidence of "done".
- Lean by default; cut YAGNI. No ceremony that doesn't buy its token cost.
- `.env.local` never committed; secrets never printed.
- Conventional commits, no AI attribution.
- Subagent models: sonnet for standard tasks, opus for complex ones. Never haiku, never fable.
- Reports are calibrated for phone monitoring: a scannable RESUMEN and a deeper TÉCNICO;
  "REQUIERE TU DECISIÓN" only appears when there is actually a decision.
- Human-in-the-loop is checkpoint two-way over Telegram: send + `wait` for a reply.
  - When the dev replies, ACK immediately (`say "entendido: ..."`) so they know it landed.
  - Non-blocker checkpoints are SOFT: if no reply within the wait window, continue anyway.
  - Only a real BLOCKER hard-stops until the dev decides — never guess past a blocker.

## Retros
<!-- Each block appends: date · block · what worked · what to change · escalations count -->
- 2026-07-22 · B0 · Checkpoint two-way + richer report shipped. Learned: branch from the
  real latest commit, not `main`, when `main` lags behind unmerged work (cost a rebase).
  Escalations: 1 (stale-base decision).
