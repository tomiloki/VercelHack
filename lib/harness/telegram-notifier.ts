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
