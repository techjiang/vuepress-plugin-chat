import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'
import { createChatProxy } from '../lib/server/proxy.js'

function makeReq(method, body, headers = {}) {
  const req = Readable.from([JSON.stringify(body || {})])
  req.method = method
  req.headers = headers
  req.socket = { remoteAddress: '127.0.0.1' }
  return req
}

function makeRes() {
  const chunks = []
  return {
    statusCode: 200,
    headersSent: false,
    setHeader() {},
    end(text) { chunks.push(text || '') },
    body() { return chunks.join('') }
  }
}

test('只接受 POST', async () => {
  const handler = createChatProxy({ apiKey: 'test' })
  const res = makeRes()
  await handler(makeReq('GET'), res)
  assert.equal(res.statusCode, 405)
})

test('校验 Origin 白名单', async () => {
  const handler = createChatProxy({ apiKey: 'test', allowOrigins: ['https://docs.example.com'] })
  const res = makeRes()
  await handler(makeReq('POST', { messages: [] }, { origin: 'https://evil.example' }), res)
  assert.equal(res.statusCode, 403)
})

test('缺少 messages 时返回 400，不会请求上游', async () => {
  const handler = createChatProxy({ apiKey: 'test' })
  const res = makeRes()
  await handler(makeReq('POST', {}), res)
  assert.equal(res.statusCode, 400)
})

test('未配置密钥时返回 500', async () => {
  const previous = process.env.OPENAI_API_KEY
  delete process.env.OPENAI_API_KEY
  try {
    const handler = createChatProxy()
    const res = makeRes()
    await handler(makeReq('POST', { messages: [{ role: 'user', content: 'hi' }] }), res)
    assert.equal(res.statusCode, 500)
  } finally {
    if (previous !== undefined) process.env.OPENAI_API_KEY = previous
  }
})

test('同一 IP 超过限额返回 429', async () => {
  const handler = createChatProxy({
    apiKey: 'test',
    rateLimit: { windowMs: 60_000, max: 1 }
  })
  const first = makeRes()
  await handler(makeReq('POST', {}), first)
  assert.equal(first.statusCode, 400)

  const second = makeRes()
  await handler(makeReq('POST', {}), second)
  assert.equal(second.statusCode, 429)
})
