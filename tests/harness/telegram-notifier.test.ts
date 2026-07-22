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
