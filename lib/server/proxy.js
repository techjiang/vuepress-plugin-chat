import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

/**
 * 同源聊天代理参考实现（零依赖，Node 18+）。
 *
 * 密钥只存在于服务端环境变量，绝不会进入静态站点 bundle。
 * 可挂载到 Vercel / Netlify Functions / 自建 Express / VuePress dev server。
 *
 * @param {object} config
 * @param {string} config.apiKey         默认读取 process.env.OPENAI_API_KEY
 * @param {string} config.endpoint       上游地址，默认 OpenAI chat/completions
 * @param {string} config.model          服务端强制使用的模型
 * @param {string[]} config.allowOrigins 允许的 Origin，空数组表示不校验
 * @param {{windowMs:number,max:number}} config.rateLimit
 */
export function createChatProxy(config = {}) {
  const apiKey = config.apiKey || process.env.OPENAI_API_KEY || ''
  const upstream = config.endpoint || 'https://api.openai.com/v1/chat/completions'
  const model = config.model || process.env.OPENAI_MODEL || 'gpt-4o-mini'
  const allowOrigins = Array.isArray(config.allowOrigins) ? config.allowOrigins : []
  const windowMs = config.rateLimit?.windowMs ?? 60_000
  const maxRequests = config.rateLimit?.max ?? 20
  const buckets = new Map()

  function isRateLimited(key) {
    const now = Date.now()
    const entry = buckets.get(key)
    if (!entry || now - entry.start > windowMs) {
      buckets.set(key, { start: now, count: 1 })
      return false
    }
    entry.count += 1
    return entry.count > maxRequests
  }

  async function readBody(req, limit = 1024 * 1024) {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > limit) throw Object.assign(new Error('请求体过大'), { status: 413 })
      chunks.push(chunk)
    }
    if (!chunks.length) return {}
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'))
    } catch {
      throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 })
    }
  }

  function reply(res, status, text) {
    res.statusCode = status
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: text }))
  }

  return async function chatProxy(req, res) {
    try {
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.setHeader('Allow', 'POST')
        return reply(res, 405, 'Method Not Allowed')
      }

      const origin = req.headers?.origin || ''
      if (allowOrigins.length && !allowOrigins.includes(origin)) {
        return reply(res, 403, 'Origin not allowed')
      }

      const clientIp =
        req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
        req.socket?.remoteAddress ||
        'unknown'
      if (isRateLimited(clientIp)) return reply(res, 429, 'Too Many Requests')

      if (!apiKey) return reply(res, 500, '服务端未配置 OPENAI_API_KEY')

      const body = await readBody(req)
      if (!Array.isArray(body.messages) || body.messages.length === 0) {
        return reply(res, 400, 'messages 不能为空')
      }
      // 服务端限制历史长度，避免恶意超大请求。
      const messages = body.messages.slice(-30)

      const upstreamResponse = await fetch(upstream, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          // 模型由服务端强制决定，客户端传的 model 不可信。
          model,
          temperature: typeof body.temperature === 'number' ? body.temperature : 0.4,
          stream: true,
          messages
        })
      })

      res.statusCode = upstreamResponse.status
      res.setHeader(
        'Content-Type',
        upstreamResponse.headers.get('content-type') || 'text/event-stream'
      )
      res.setHeader('Cache-Control', 'no-cache, no-transform')
      res.setHeader('X-Accel-Buffering', 'no')

      if (!upstreamResponse.body) {
        return res.end(await upstreamResponse.text())
      }

      await pipeline(Readable.fromWeb(upstreamResponse.body), res)
    } catch (error) {
      if (!res.headersSent) reply(res, error.status || 500, error.message || 'Internal Error')
      else res.end()
    }
  }
}

export default createChatProxy
