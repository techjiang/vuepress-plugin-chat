import { fetchWithTimeout, readStream } from '../utils/sse.js'

/**
 * OpenAI 兼容协议的流式 provider。
 * endpoint 必须是同源代理路径，密钥只存在于服务端。
 */
export function createOpenAIProvider({ endpoint, model, temperature, timeout, headers = {} }) {
  return {
    name: 'openai',
    async chat({ messages, signal, onToken, model: overrideModel }) {
      const response = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream, application/json',
            ...headers
          },
          body: JSON.stringify({
            model: overrideModel || model,
            temperature,
            stream: true,
            messages
          })
        },
        timeout,
        signal
      )

      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        throw new Error(`请求失败（${response.status}）：${detail.slice(0, 300)}`)
      }

      return readStream(response, onToken, signal)
    }
  }
}
