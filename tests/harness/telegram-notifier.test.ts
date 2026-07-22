import test from 'node:test'
import assert from 'node:assert/strict'
import {
  composePrSummary,
  composeBlockerAlert,
  parseReportEnv,
  sendReport,
  waitForReply,
  type PrSummary,
} from '../../lib/harness/telegram-notifier'

function basePrSummary(): PrSummary {
  return {
    block: 'B0',
    title: 'Notificador',
    headline: 'Canal de reportes listo.',
    status: 'green',
    summary: ['notificador core + CLI'],
    impact: 'seguís desde el celular',
    architecture: ['composición pura separada del I/O'],
    files: ['+ lib/harness/telegram-notifier.ts — core'],
    tests: '6/6 verdes',
    commits: ['abc1234 feat(harness): notifier'],
  }
}

test('composePrSummary renders the two-part structure with headline and status', () => {
  const msg = composePrSummary(basePrSummary())
  assert.match(msg, /✅ PR · Bloque B0 — Notificador/)
  assert.match(msg, /Canal de reportes listo\./)
  assert.match(msg, /📋 RESUMEN/)
  assert.match(msg, /🔧 TÉCNICO/)
  assert.match(msg, /• notificador core \+ CLI/)
  assert.match(msg, /• Estado: 🟢 verde/)
  assert.match(msg, /Arquitectura \/ patterns:/)
  assert.match(msg, /abc1234/)
})

test('composePrSummary omits the decision section when there are no decisions', () => {
  const msg = composePrSummary(basePrSummary())
  assert.doesNotMatch(msg, /REQUIERE TU DECISIÓN/)
})

test('composePrSummary includes the decision section, numbered, when decisions exist', () => {
  const msg = composePrSummary({ ...basePrSummary(), decisions: ['diferenciar prefijos de error', 'confirmar umbral'] })
  assert.match(msg, /⚠️ REQUIERE TU DECISIÓN \(2\)/)
  assert.match(msg, /1\. diferenciar prefijos de error/)
  assert.match(msg, /2\. confirmar umbral/)
})

test('composePrSummary omits the flow section when there is no flow, includes it when present', () => {
  assert.doesNotMatch(composePrSummary(basePrSummary()), /🔀 FLUJO/)
  const withFlow = composePrSummary({ ...basePrSummary(), flow: ['reporte', 'espera tu respuesta', 'continúa'] })
  assert.match(withFlow, /🔀 FLUJO/)
  assert.match(withFlow, /reporte\n {2}↓\nespera tu respuesta/)
})

test('composePrSummary uses the blocked header emoji when status is blocked', () => {
  const msg = composePrSummary({ ...basePrSummary(), status: 'blocked' })
  assert.match(msg, /🔴 PR · Bloque B0/)
  assert.match(msg, /• Estado: 🔴 bloqueado/)
})

test('composeBlockerAlert numbers the options and asks for a reply', () => {
  const msg = composeBlockerAlert({
    block: 'B1',
    step: 'gates',
    problem: 'falta AI_GATEWAY_API_KEY',
    options: ['lo pongo yo', 'segui sin gateway'],
  })
  assert.match(msg, /⛔ BLOQUEO · Bloque B1 \(gates\)/)
  assert.match(msg, /1\. lo pongo yo/)
  assert.match(msg, /Respondé para decidir/)
})

test('parseReportEnv extracts token and chat id and strips surrounding whitespace', () => {
  assert.deepEqual(
    parseReportEnv('TELEGRAM_REPORT_BOT_TOKEN = abc \nTELEGRAM_REPORT_CHAT_ID=123\n'),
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

test('waitForReply returns the matching message from the developer chat and sets the offset', async () => {
  let capturedUrl = ''
  const fakeFetch = async (url: string) => {
    capturedUrl = url
    return {
      ok: true,
      json: async () => ({
        ok: true,
        result: [
          { update_id: 41, message: { chat: { id: 999 }, text: 'de otro chat' } },
          { update_id: 42, message: { chat: { id: 7155021629 }, text: 'seguí' } },
        ],
      }),
    }
  }
  const r = await waitForReply({ token: 't', chatId: '7155021629' }, { sinceUpdateId: 40, fetchImpl: fakeFetch as any })
  assert.deepEqual(r, { reply: { text: 'seguí', updateId: 42 }, lastUpdateId: 42 })
  assert.match(capturedUrl, /offset=41/)
  assert.match(capturedUrl, /timeout=30/)
})

test('waitForReply reports no reply but drains the offset past non-matching updates', async () => {
  // A sticker/photo/stray update from any chat must advance lastUpdateId so the caller
  // does not re-fetch it forever (the checkpoint-two-way busy-spin bug).
  const fakeFetch = async () => ({
    ok: true,
    json: async () => ({
      ok: true,
      result: [
        { update_id: 5, message: { chat: { id: 111 }, text: 'ajeno' } },
        { update_id: 6, message: { chat: { id: 7155021629 }, sticker: {} } },
      ],
    }),
  })
  const r = await waitForReply({ token: 't', chatId: '7155021629' }, { sinceUpdateId: 4, fetchImpl: fakeFetch as any })
  assert.deepEqual(r, { reply: null, lastUpdateId: 6 })
})

test('waitForReply keeps the incoming offset when the poll returns nothing', async () => {
  const fakeFetch = async () => ({ ok: true, json: async () => ({ ok: true, result: [] }) })
  const r = await waitForReply({ token: 't', chatId: '7155021629' }, { sinceUpdateId: 9, fetchImpl: fakeFetch as any })
  assert.deepEqual(r, { reply: null, lastUpdateId: 9 })
})
