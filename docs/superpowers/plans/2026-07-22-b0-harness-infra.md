# B0 · Harness Infrastructure — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Assemble the lean harness infrastructure — a tested Telegram notifier, a coverage gate in `validate`, and the versioned playbook + block recipe — so that B1+ can run with the full human-in-the-loop.

**Architecture:** Split the notifier into a **pure, testable core** (`lib/harness/telegram-notifier.ts` — message composition + env parsing + an injectable-fetch send) and a **thin CLI** (`scripts/notify-telegram.ts`) the harness invokes explicitly at PR-open and on blockers. No settings.json hooks (the rich summaries are agent-composed, so an explicit call is simpler than a dumb hook). Coverage via `c8` wired into `pnpm validate`. Playbook + recipe are plain markdown.

**Tech Stack:** Node 22.23.1, pnpm 11.7.0, TypeScript, `node:test` run via `tsx`, `c8` for coverage.

## Global Constraints

- Node **22.23.1**, pnpm **11.7.0** (pnpm requires Node ≥22.13).
- Tests are `node:test` files run with `tsx --test`; assertions via `node:assert/strict`.
- Conventional commits; **no** `Co-Authored-By` / AI attribution.
- `.env.local` is **never committed** (gitignored); it holds `TELEGRAM_REPORT_BOT_TOKEN` and `TELEGRAM_REPORT_CHAT_ID` (already set + verified).
- Lean per the trimmed design: no per-sub-objective worktrees, no Level-2 self-modification, console-only observability.
- B0 runs on branch **`agent/b0-harness-infra`**, branched from **`main`** (to stay isolated from B1's pending points work on `agent/bulletproof-core-loop`).

---

### Task 1: Telegram notifier core (pure + tested)

**Files:**
- Create: `lib/harness/telegram-notifier.ts`
- Test: `tests/harness/telegram-notifier.test.ts`

**Interfaces:**
- Produces:
  - `type PrSummary = { block: string; title: string; prUrl: string; architecture: string[]; product: string[]; patterns: string[]; notes: string[] }`
  - `type BlockerAlert = { block: string; step: string; problem: string; options: string[] }`
  - `type ReportEnv = { token: string; chatId: string }`
  - `composePrSummary(s: PrSummary): string`
  - `composeBlockerAlert(a: BlockerAlert): string`
  - `parseReportEnv(envFileContents: string): ReportEnv`
  - `sendReport(env: ReportEnv, text: string, fetchImpl?): Promise<{ ok: boolean; error?: string }>`

- [ ] **Step 1: Create the branch**

```bash
git switch main && git switch -c agent/b0-harness-infra
```

- [ ] **Step 2: Write the failing tests**

Create `tests/harness/telegram-notifier.test.ts`:

```ts
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  composePrSummary,
  composeBlockerAlert,
  parseReportEnv,
  sendReport,
} from '../../lib/harness/telegram-notifier'

test('composePrSummary includes non-empty sections and omits empty ones', () => {
  const msg = composePrSummary({
    block: 'B0', title: 'Notifier', prUrl: 'http://pr/1',
    architecture: ['capa testeable'], product: [], patterns: ['container/presentational'], notes: [],
  })
  assert.match(msg, /B0: Notifier/)
  assert.match(msg, /Arquitectura/)
  assert.match(msg, /• capa testeable/)
  assert.doesNotMatch(msg, /Producto/)
  assert.match(msg, /http:\/\/pr\/1/)
})

test('composeBlockerAlert numbers the options', () => {
  const msg = composeBlockerAlert({
    block: 'B1', step: 'gates', problem: 'falta AI_GATEWAY_API_KEY',
    options: ['lo pongo yo', 'segui sin gateway'],
  })
  assert.match(msg, /Bloqueo . B1 \(gates\)/)
  assert.match(msg, /1\. lo pongo yo/)
  assert.match(msg, /2\. segui sin gateway/)
})

test('parseReportEnv extracts token and chat id', () => {
  assert.deepEqual(
    parseReportEnv('TELEGRAM_REPORT_BOT_TOKEN=abc\nTELEGRAM_REPORT_CHAT_ID=123\n'),
    { token: 'abc', chatId: '123' },
  )
})

test('parseReportEnv throws when a var is missing', () => {
  assert.throws(() => parseReportEnv('FOO=bar'), /Faltan/)
})

test('sendReport posts to Telegram and reports ok', async () => {
  let captured: { url: string; init: any } | null = null
  const fakeFetch = async (url: string, init: any) => {
    captured = { url, init }
    return { ok: true, json: async () => ({ ok: true }) }
  }
  const r = await sendReport({ token: 't', chatId: 'c' }, 'hola', fakeFetch as any)
  assert.equal(r.ok, true)
  assert.match(captured!.url, /bott\/sendMessage$/)
  assert.deepEqual(JSON.parse(captured!.init.body), { chat_id: 'c', text: 'hola' })
})

test('sendReport surfaces Telegram error description', async () => {
  const fakeFetch = async () => ({ ok: true, json: async () => ({ ok: false, description: 'chat not found' }) })
  const r = await sendReport({ token: 't', chatId: 'c' }, 'hola', fakeFetch as any)
  assert.deepEqual(r, { ok: false, error: 'chat not found' })
})
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `./node_modules/.bin/tsx --test tests/harness/telegram-notifier.test.ts`
Expected: FAIL — cannot find module `../../lib/harness/telegram-notifier`.

- [ ] **Step 4: Write the implementation**

Create `lib/harness/telegram-notifier.ts`:

```ts
export type PrSummary = {
  block: string
  title: string
  prUrl: string
  architecture: string[]
  product: string[]
  patterns: string[]
  notes: string[]
}

export type BlockerAlert = {
  block: string
  step: string
  problem: string
  options: string[]
}

export type ReportEnv = { token: string; chatId: string }

type FetchLike = (url: string, init?: unknown) => Promise<{ ok: boolean; json: () => Promise<any> }>

function bulletSection(label: string, items: string[]): string {
  return items.length ? `\n${label}:\n${items.map((i) => `• ${i}`).join('\n')}` : ''
}

export function composePrSummary(s: PrSummary): string {
  return [
    `✅ PR listo — ${s.block}: ${s.title}`,
    bulletSection('Arquitectura', s.architecture),
    bulletSection('Producto', s.product),
    bulletSection('Patterns', s.patterns),
    bulletSection('Notas', s.notes),
    `\n${s.prUrl}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function composeBlockerAlert(a: BlockerAlert): string {
  return [
    `⛔ Bloqueo — ${a.block} (${a.step})`,
    `\n${a.problem}`,
    a.options.length ? `\nOpciones:\n${a.options.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export function parseReportEnv(envFileContents: string): ReportEnv {
  const env: Record<string, string> = {}
  for (const line of envFileContents.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  const token = env.TELEGRAM_REPORT_BOT_TOKEN
  const chatId = env.TELEGRAM_REPORT_CHAT_ID
  if (!token || !chatId) {
    throw new Error('Faltan TELEGRAM_REPORT_BOT_TOKEN o TELEGRAM_REPORT_CHAT_ID en .env.local')
  }
  return { token, chatId }
}

export async function sendReport(
  env: ReportEnv,
  text: string,
  fetchImpl: FetchLike = fetch as unknown as FetchLike,
): Promise<{ ok: boolean; error?: string }> {
  const res = await fetchImpl(`https://api.telegram.org/bot${env.token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.chatId, text }),
  })
  const data = await res.json()
  return data.ok ? { ok: true } : { ok: false, error: data.description ?? 'unknown' }
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `./node_modules/.bin/tsx --test tests/harness/telegram-notifier.test.ts`
Expected: PASS — 6 tests.

- [ ] **Step 6: Commit**

```bash
git add lib/harness/telegram-notifier.ts tests/harness/telegram-notifier.test.ts
git commit -m "feat(harness): tested Telegram notifier core (compose + env + send)"
```

---

### Task 2: notify-telegram CLI + live verification

**Files:**
- Create: `scripts/notify-telegram.ts`

**Interfaces:**
- Consumes: `parseReportEnv`, `sendReport`, `composePrSummary`, `composeBlockerAlert` from Task 1.
- Produces: CLI `tsx scripts/notify-telegram.ts <pr|blocker> <payload.json>` (payload also accepted on stdin).

- [ ] **Step 1: Write the CLI**

Create `scripts/notify-telegram.ts`:

```ts
import { readFileSync } from 'node:fs'
import {
  parseReportEnv,
  sendReport,
  composePrSummary,
  composeBlockerAlert,
} from '../lib/harness/telegram-notifier'

async function main() {
  const [mode, payloadPath] = process.argv.slice(2)
  if (mode !== 'pr' && mode !== 'blocker') {
    console.error('uso: tsx scripts/notify-telegram.ts <pr|blocker> <payload.json>')
    process.exit(1)
  }
  const raw = payloadPath ? readFileSync(payloadPath, 'utf8') : readFileSync(0, 'utf8')
  const payload = JSON.parse(raw)
  const text = mode === 'pr' ? composePrSummary(payload) : composeBlockerAlert(payload)
  const env = parseReportEnv(readFileSync('.env.local', 'utf8'))
  const r = await sendReport(env, text)
  if (!r.ok) {
    console.error('Telegram error:', r.error)
    process.exit(1)
  }
  console.log('notificación enviada')
}

main().catch((e) => {
  console.error('fallo notify-telegram:', e instanceof Error ? e.message : e)
  process.exit(1)
})
```

- [ ] **Step 2: Create a sample payload**

Create a throwaway file `scratch-pr.json` (do NOT commit it):

```json
{ "block": "B0", "title": "smoke test del notificador", "prUrl": "http://example/pr/0", "architecture": ["core testeable + CLI fino"], "product": [], "patterns": ["separación composición/IO"], "notes": ["mensaje de prueba desde el CLI"] }
```

- [ ] **Step 3: Run the CLI and verify Telegram receives it**

Run: `./node_modules/.bin/tsx scripts/notify-telegram.ts pr scratch-pr.json`
Expected: prints `notificación enviada`, and the message arrives in Telegram from `@VercelReportBot`.

- [ ] **Step 4: Clean up the scratch file**

Run: `rm scratch-pr.json`

- [ ] **Step 5: Commit**

```bash
git add scripts/notify-telegram.ts
git commit -m "feat(harness): notify-telegram CLI for PR summaries and blocker alerts"
```

---

### Task 3: Coverage gate wired into `validate`

**Files:**
- Modify: `package.json` (add `c8` devDependency + `test:coverage` script + wire `validate`)

**Interfaces:**
- Produces: `pnpm test:coverage` (reports + enforces a line-coverage floor over `lib/**`); `pnpm validate` runs it.

- [ ] **Step 1: Add c8**

Run: `pnpm add -D c8`
Expected: `c8` appears under `devDependencies`.

- [ ] **Step 2: Add the harness test to `test:ai`**

So the notifier test runs in the standard suite (and is therefore counted in coverage), append its path to the existing `test:ai` script in `package.json`:

```json
"test:ai": "tsx --test tests/habitquest-agent.test.ts tests/habitquest-tools.test.ts tests/chat-web-ui.test.tsx tests/habitquest-bot.test.ts tests/habitquest-onboarding.test.ts tests/harness/telegram-notifier.test.ts",
```

Verify: `pnpm test:ai` → all tests pass, including the 6 harness tests.

- [ ] **Step 3: Measure current coverage (to set an honest floor)**

Run: `./node_modules/.bin/c8 --include='lib/**' --reporter=text-summary pnpm test:ai`
Expected: prints a coverage summary. **Record the "Lines %" value** — call it `FLOOR` (round DOWN to the nearest whole number). Using `pnpm test:ai` here guarantees the measured set matches what `test:coverage` enforces in Step 4.

- [ ] **Step 4: Add the coverage scripts to `package.json`**

Set `test:coverage` (replace `<FLOOR>` with the number from Step 3) and wire `validate`:

```json
"test:coverage": "c8 --include='lib/**' --check-coverage --lines <FLOOR> --reporter=text --reporter=text-summary pnpm test:ai",
"validate": "pnpm lint && pnpm typecheck && pnpm test:coverage"
```

Rationale: enforce at today's real floor now; B1 ratchets it up toward the 80% target as `lib/ai/` coverage grows.

- [ ] **Step 5: Verify the gate passes at the floor**

Run: `pnpm validate`
Expected: lint + typecheck pass, coverage runs, all tests pass, coverage ≥ `FLOOR` → exit 0.

- [ ] **Step 6: Verify the gate FAILS above the floor (sanity check)**

Run: `./node_modules/.bin/c8 --include='lib/**' --check-coverage --lines 100 pnpm test:ai`
Expected: FAIL — coverage below 100% → non-zero exit. (Confirms the threshold is actually enforced. Do not commit this value.)

- [ ] **Step 7: Commit**

```bash
git add package.json pnpm-lock.yaml
git commit -m "chore(harness): enforce line-coverage floor in validate via c8"
```

---

### Task 4: Harness playbook + block recipe

**Files:**
- Create: `docs/harness/playbook.md`
- Create: `docs/harness/block-recipe.md`

**Interfaces:**
- Produces: the runbook the harness follows per block, and the living playbook that retros append to.

- [ ] **Step 1: Write the block recipe**

Create `docs/harness/block-recipe.md`:

```markdown
# Block Recipe

How the harness executes one block. See the design doc
`docs/superpowers/specs/2026-07-22-bulletproof-core-loop-agent-harness-design.md`.

1. **Decision gate** — surface the block's key product/architecture/pattern decisions; ASK the
   human (via chat); wait for answers.
2. **Plan (dial)** — full SDD only for novel/risky blocks; a lightweight inline plan otherwise.
3. **Build** — per sub-objective: apply → gates (`pnpm validate`) → commit onto the block branch.
   Gates red → fix. Never skip gates.
4. **Judgment (once)** — run judgment-day before the PR. Fail → fix → re-judge (max 2, then escalate).
5. **PR + report** — open the PR; send the Telegram PR summary:
   `tsx scripts/notify-telegram.ts pr <payload.json>`. Human reviews + merges.
6. **Retro (Level 1)** — save learnings to engram; append to the playbook.

**On any blocker** (missing key, unreachable dep, hard ambiguity): STOP and send a Telegram alert:
`tsx scripts/notify-telegram.ts blocker <payload.json>`. Wait for the human's decision.
```

- [ ] **Step 2: Write the playbook seed**

Create `docs/harness/playbook.md`:

```markdown
# Harness Playbook

Living standards the harness follows and updates at each block's retro. Append; don't rewrite history.

## Standards
- Verify before asserting; tests are the evidence of "done".
- Lean by default; cut YAGNI. No ceremony that doesn't buy its token cost.
- `.env.local` never committed; secrets never printed.
- Conventional commits, no AI attribution.

## Retros
<!-- Each block appends: date · block · what worked · what to change · escalations count -->
```

- [ ] **Step 3: Commit**

```bash
git add docs/harness/block-recipe.md docs/harness/playbook.md
git commit -m "docs(harness): block recipe and playbook seed"
```

---

## Definition of Done (B0)

- `pnpm validate` runs lint + typecheck + tests **with an enforced coverage floor**, exit 0.
- `tsx scripts/notify-telegram.ts pr|blocker` delivers a message to `@VercelReportBot`, verified live.
- `docs/harness/block-recipe.md` + `docs/harness/playbook.md` exist and describe the runnable loop.
- All committed on `agent/b0-harness-infra`; ready for a PR + the first Telegram PR summary.
