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
