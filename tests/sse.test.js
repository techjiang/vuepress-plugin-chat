import assert from 'node:assert/strict'
import test from 'node:test'
import { readStream } from '../lib/client/utils/sse.js'

test('解析非流式 JSON 响应', async () => {
  const response = new Response(
    JSON.stringify({ choices: [{ message: { content: '你好' } }] }),
    { headers: { 'content-type': 'application/json' } }
  )
  let seen = ''
  const result = await readStream(response, (delta, full) => { seen = full })
  assert.equal(result, '你好')
  assert.equal(seen, '你好')
})

test('解析 SSE 增量帧并跳过 [DONE]', async () => {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"你"}}]}\n\n'))
      controller.enqueue(encoder.encode('data: {"choices":[{"delta":{"content":"好"}}]}\n\n'))
      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    }
  })
  const response = new Response(stream, {
    headers: { 'content-type': 'text/event-stream; charset=utf-8' }
  })

  const deltas = []
  const result = await readStream(response, (delta) => deltas.push(delta))
  assert.equal(result, '你好')
  assert.deepEqual(deltas, ['你', '好'])
})
