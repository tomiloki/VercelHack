import { readFileSync } from 'node:fs'
import {
  parseReportEnv,
  sendReport,
  waitForReply,
  composePrSummary,
  composeBlockerAlert,
} from '../lib/harness/telegram-notifier'

const USAGE = 'uso: tsx scripts/notify-telegram.ts <pr|blocker|wait|say> [payload.json | sinceUpdateId | texto]'

function loadEnv() {
  try {
    return parseReportEnv(readFileSync('.env.local', 'utf8'))
  } catch (e) {
    console.error('config inválida:', e instanceof Error ? e.message : e)
    process.exit(1)
  }
}

function loadPayload(path: string | undefined): any {
  try {
    return JSON.parse(path ? readFileSync(path, 'utf8') : readFileSync(0, 'utf8'))
  } catch (e) {
    console.error('payload inválido:', e instanceof Error ? e.message : e)
    process.exit(1)
  }
}

async function send(text: string) {
  const env = loadEnv()
  const r = await sendReport(env, text)
  if (!r.ok) {
    console.error('Telegram error:', r.error)
    process.exit(1)
  }
  console.log('notificación enviada')
}

// Blocks polling Telegram until the developer replies (checkpoint two-way).
// Bounded by maxPolls * ~30s so a single run never hangs indefinitely.
async function waitForDeveloperReply(sinceUpdateId?: number) {
  const env = loadEnv()
  const maxPolls = 18 // ~9 min of long-polling
  let cursor = sinceUpdateId
  for (let i = 0; i < maxPolls; i++) {
    const { reply, lastUpdateId } = await waitForReply(env, { sinceUpdateId: cursor, timeoutSec: 30 })
    if (reply) {
      console.log(JSON.stringify(reply))
      return
    }
    // Drain non-matching updates so the next poll long-waits for genuinely new ones.
    if (lastUpdateId != null) cursor = lastUpdateId
  }
  console.error('sin respuesta en la ventana de espera')
  process.exit(2)
}

async function main() {
  const [mode, arg] = process.argv.slice(2)
  if (mode === 'pr') return send(composePrSummary(loadPayload(arg)))
  if (mode === 'blocker') return send(composeBlockerAlert(loadPayload(arg)))
  if (mode === 'wait') return waitForDeveloperReply(arg ? Number(arg) : undefined)
  if (mode === 'say') return send((arg ?? readFileSync(0, 'utf8')).trim())
  console.error(USAGE)
  process.exit(1)
}

main().catch((e) => {
  console.error('fallo notify-telegram:', e instanceof Error ? e.message : e)
  process.exit(1)
})
