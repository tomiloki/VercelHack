export type PrStatus = 'green' | 'attention' | 'blocked'

export type PrSummary = {
  block: string
  title: string
  headline: string
  status: PrStatus
  summary: string[]
  impact?: string
  decisions?: string[]
  flow?: string[]
  architecture: string[]
  files: string[]
  tests?: string
  commits: string[]
  notes?: string[]
  prUrl?: string
}

export type BlockerAlert = {
  block: string
  step: string
  problem: string
  options: string[]
}

export type ReportEnv = { token: string; chatId: string }

type FetchLike = (url: string, init?: unknown) => Promise<{ ok: boolean; json: () => Promise<any> }>

const STATUS_LABEL: Record<PrStatus, string> = {
  green: '🟢 verde',
  attention: '🟡 atención',
  blocked: '🔴 bloqueado',
}

const HEADER_EMOJI: Record<PrStatus, string> = {
  green: '✅',
  attention: '⚠️',
  blocked: '🔴',
}

function bullets(items: string[]): string {
  return items.map((i) => `• ${i}`).join('\n')
}

function section(title: string, body: string | null): string | null {
  return body ? `${title}\n${body}` : null
}

export function composePrSummary(s: PrSummary): string {
  const resumen = [
    bullets(s.summary),
    s.impact ? `• Impacto: ${s.impact}` : null,
    `• Estado: ${STATUS_LABEL[s.status]}`,
  ]
    .filter(Boolean)
    .join('\n')

  const decisions =
    s.decisions && s.decisions.length
      ? `⚠️ REQUIERE TU DECISIÓN (${s.decisions.length})\n${s.decisions.map((d, i) => `${i + 1}. ${d}`).join('\n')}`
      : null

  const flow = s.flow && s.flow.length ? `🔀 FLUJO\n${s.flow.join('\n  ↓\n')}` : null

  const tecnico = [
    section('Arquitectura / patterns:', bullets(s.architecture)),
    section('Archivos:', bullets(s.files)),
    s.tests ? `Tests / calidad:\n${s.tests}` : null,
    section('Commits:', bullets(s.commits)),
    s.notes && s.notes.length ? section('Notas:', bullets(s.notes)) : null,
  ]
    .filter(Boolean)
    .join('\n\n')

  const header = `${HEADER_EMOJI[s.status]} PR · Bloque ${s.block} — ${s.title}\n${s.headline}`

  return [
    header,
    '━━━━━━━ 📋 RESUMEN ━━━━━━━',
    resumen,
    decisions,
    flow,
    '━━━━━━━ 🔧 TÉCNICO ━━━━━━━',
    tecnico,
    s.prUrl ? `🔗 PR: ${s.prUrl}` : null,
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function composeBlockerAlert(a: BlockerAlert): string {
  return [
    `⛔ BLOQUEO · Bloque ${a.block} (${a.step})`,
    a.problem,
    a.options.length ? `Opciones:\n${a.options.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : null,
    'Respondé para decidir cómo sigo.',
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function parseReportEnv(envFileContents: string): ReportEnv {
  const env: Record<string, string> = {}
  for (const line of envFileContents.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/)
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

// One long-poll for the next message from the developer's chat. The caller loops
// this (advancing sinceUpdateId) until it gets a non-null reply — that is the
// checkpoint-based two-way: the harness only polls while waiting at a checkpoint,
// never as a persistent listener.
export type WaitForReplyResult = {
  reply: { text: string; updateId: number } | null
  // Highest update_id seen this poll (or the incoming sinceUpdateId if none). The
  // caller passes it back as sinceUpdateId so non-matching updates (stickers, photos,
  // stray events) are drained instead of re-fetched forever — otherwise a fixed offset
  // makes getUpdates return the same queued update instantly and burns the budget.
  lastUpdateId: number | null
}

export async function waitForReply(
  env: ReportEnv,
  opts: { sinceUpdateId?: number; timeoutSec?: number; fetchImpl?: FetchLike } = {},
): Promise<WaitForReplyResult> {
  const timeoutSec = opts.timeoutSec ?? 30
  const fetchImpl = opts.fetchImpl ?? (fetch as unknown as FetchLike)
  const params = new URLSearchParams({ timeout: String(timeoutSec) })
  if (opts.sinceUpdateId != null) params.set('offset', String(opts.sinceUpdateId + 1))

  const res = await fetchImpl(`https://api.telegram.org/bot${env.token}/getUpdates?${params.toString()}`)
  const data = await res.json()
  if (!data.ok) return { reply: null, lastUpdateId: opts.sinceUpdateId ?? null }

  let lastUpdateId = opts.sinceUpdateId ?? null
  for (const update of data.result ?? []) {
    lastUpdateId = update.update_id
    const message = update.message ?? update.edited_message
    if (message && String(message.chat?.id) === env.chatId && typeof message.text === 'string') {
      return { reply: { text: message.text, updateId: update.update_id }, lastUpdateId: update.update_id }
    }
  }
  return { reply: null, lastUpdateId }
}
