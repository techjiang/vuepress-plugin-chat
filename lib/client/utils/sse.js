/**
 * 解析 OpenAI 兼容的 SSE 流，同时兼容非流式 JSON 响应。
 * 只处理 data: 行，忽略 event/id/retry 与注释行。
 */
export async function readStream(response, onToken, signal) {
  const contentType = response.headers?.get?.('content-type') || ''

  if (!response.body || !/text\/event-stream/i.test(contentType)) {
    const payload = await response.json().catch(() => ({}))
    const content =
      payload.choices?.[0]?.message?.content ??
      payload.choices?.[0]?.delta?.content ??
      payload.content ??
      ''
    if (content && onToken) onToken(content, content)
    return String(content)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let full = ''

  const consumeLine = (line) => {
    if (!line.startsWith('data:')) return false
    const data = line.slice(5).trim()
    if (!data || data === '[DONE]') return false
    try {
      const json = JSON.parse(data)
      const delta =
        json.choices?.[0]?.delta?.content ??
        json.delta ??
        json.content ??
        ''
      if (delta) {
        full += delta
        onToken?.(delta, full)
      }
    } catch {
      // 忽略不完整或协议外的 data 帧
    }
    return false
  }

  try {
    while (true) {
      if (signal?.aborted) break
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''
      for (const line of lines) consumeLine(line.trim())
    }
    if (buffer.trim()) consumeLine(buffer.trim())
  } finally {
    reader.releaseLock?.()
  }

  return full
}

/** 带超时的 fetch，abort 沿用外部 signal。 */
export async function fetchWithTimeout(url, init, timeout = 30000, signal) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  const onAbort = () => controller.abort()
  signal?.addEventListener?.('abort', onAbort, { once: true })

  try {
    return await fetch(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener?.('abort', onAbort)
  }
}
