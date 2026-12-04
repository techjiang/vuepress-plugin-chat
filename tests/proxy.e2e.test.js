import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import test from 'node:test'
import { createChatProxy } from '../lib/server/proxy.js'

/**
 * 端到端验证：mock OpenAI 上游（真 SSE）+ createChatProxy 挂在真 HTTP 服务器上，
 * 用真实 fetch 走完整链路，覆盖单测无法触达的流式转发、上游请求体与鉴权头。
 */

const SSE_BODY = [
  'data: {"choices":[{"delta":{"content":"你"}}]}',
  '',
  'data: {"choices":[{"delta":{"content":"好"}}]}',
  '',
  'data: [DONE]',
  ''
].join('\n')

/** mock 上游：记录收到的请求，返回标准 SSE 流 */
async function startMockUpstream() {
  const seen = []
  const server = createServer((req, res) => {
    let raw = ''
    req.on('data', (c) => { raw += c })
    req.on('end', () => {
      const parsed = JSON.parse(raw || '{}')
      seen.push({ auth: req.headers.authorization, body: parsed })
      res.writeHead(200, { 'Content-Type': 'text/event-stream' })
      // 逐行延时写出，确保下游拿到的是真正的多段流
      const lines = SSE_BODY.split('\n')
      let i = 0
      const timer = setInterval(() => {
        if (i < lines.length) {
          res.write(lines[i] + '\n')
          i += 1
        } else {
          clearInterval(timer)
          res.end()
        }
      }, 15)
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, seen, port: server.address().port }
}

async function startProxy(config) {
  const server = createServer(createChatProxy(config))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}/` }
}

test('流式转发：SSE 分片逐段到达，鉴权头与请求体正确', async () => {
  const upstream = await startMockUpstream()
  const proxy = await startProxy({
    apiKey: 'sk-test-123',
    endpoint: `http://127.0.0.1:${upstream.port}/v1/chat/completions`,
    model: 'gpt-forced',
    allowOrigins: ['http://localhost:8080'],
    rateLimit: { windowMs: 60_000, max: 100 }
  })

  try {
    const res = await fetch(proxy.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:8080' },
      body: JSON.stringify({
        model: 'gpt-user-wants-this-overridden?',
        messages: [{ role: 'user', content: '你好' }],
        temperature: 0.7
      })
    })

    assert.equal(res.status, 200)
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/)
    assert.equal(res.headers.get('cache-control'), 'no-cache, no-transform')

    // 逐段读取，验证确实是流而非一次性 buffer
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    const chunks = []
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(decoder.decode(value, { stream: true }))
    }
    assert.ok(chunks.length >= 2, `应分多段到达，实际 ${chunks.length} 段`)
    const full = chunks.join('')
    assert.ok(full.includes('"content":"你"'))
    assert.ok(full.includes('"content":"好"'))
    assert.ok(full.includes('[DONE]'))

    // 上游收到的请求：密钥在 Authorization，model 被服务端强制
    assert.equal(upstream.seen.length, 1)
    assert.equal(upstream.seen[0].auth, 'Bearer sk-test-123')
    assert.equal(upstream.seen[0].body.model, 'gpt-forced')
    assert.equal(upstream.seen[0].body.stream, true)
    assert.equal(upstream.seen[0].body.temperature, 0.7)
    assert.equal(upstream.seen[0].body.messages[0].content, '你好')
  } finally {
    proxy.server.close()
    upstream.server.close()
  }
})

test('上游错误状态码原样透传', async () => {
  const upstream = createServer((req, res) => {
    res.writeHead(401, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'invalid_api_key' }))
  })
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve))
  const proxy = await startProxy({
    apiKey: 'sk-bad',
    endpoint: `http://127.0.0.1:${upstream.address().port}/v1/chat/completions`,
    rateLimit: { windowMs: 60_000, max: 100 }
  })

  try {
    const res = await fetch(proxy.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] })
    })
    assert.equal(res.status, 401)
    const json = await res.json()
    assert.equal(json.error, 'invalid_api_key')
  } finally {
    proxy.server.close()
    upstream.close()
  }
})

test('超限历史被截断到最近 30 条', async () => {
  const upstream = await startMockUpstream()
  const proxy = await startProxy({
    apiKey: 'sk-test',
    endpoint: `http://127.0.0.1:${upstream.port}/v1/chat/completions`,
    rateLimit: { windowMs: 60_000, max: 100 }
  })

  try {
    const many = Array.from({ length: 50 }, (_, i) => ({ role: 'user', content: `m${i}` }))
    await fetch(proxy.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: many })
    })
    assert.equal(upstream.seen[0].body.messages.length, 30)
    assert.equal(upstream.seen[0].body.messages[0].content, 'm20')
    assert.equal(upstream.seen[0].body.messages[29].content, 'm49')
  } finally {
    proxy.server.close()
    upstream.server.close()
  }
})

test('非白名单 Origin 被 403 拒绝', async () => {
  const proxy = await startProxy({
    apiKey: 'sk-test',
    allowOrigins: ['http://localhost:8080']
  })
  try {
    const res = await fetch(proxy.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] })
    })
    assert.equal(res.status, 403)
  } finally {
    proxy.server.close()
  }
})
