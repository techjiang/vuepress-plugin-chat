function textOf(content) {
  if (typeof content === 'string') return content
  if (Array.isArray(content)) {
    return content.map((part) => part.text || '').filter(Boolean).join(' ')
  }
  return ''
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * 零配置演示 provider：模拟逐字流式输出，便于本地预览、CI 与无障碍测试。
 * 不会发起任何网络请求。
 */
export function createMockProvider() {
  return {
    name: 'mock',
    async chat({ messages, signal, onToken }) {
      const lastUser = [...messages].reverse().find((item) => item.role === 'user')
      const question = textOf(lastUser?.content) || '你的问题'
      const answer =
        `这是 **plugin-chat** 的演示回复（provider: mock）。\n\n` +
        `你问的是：${question}\n\n` +
        `接入真实模型只需两步：\n\n` +
        `1. 部署 \`lib/server/proxy.js\` 作为同源代理\n` +
        `2. 在配置中指定 \`endpoint: '/api/plugin-chat/chat'\`\n\n` +
        `现在你可以先体验流式输出、上下文与主题集成。`

      let full = ''
      for (const char of answer) {
        if (signal?.aborted) break
        full += char
        onToken?.(char, full)
        await sleep(12)
      }
      return full
    }
  }
}
