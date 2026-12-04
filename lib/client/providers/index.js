import { getRuntimeOptions, getSiteOptions } from '../config.js'
import { createMockProvider } from './mock.js'
import { createOpenAIProvider } from './openai.js'

export function resolveProvider() {
  const site = getSiteOptions()
  const runtime = getRuntimeOptions()

  const custom = runtime.providers?.[site.provider]
  if (custom) return custom

  if (site.provider === 'mock') return createMockProvider()
  if (site.provider === 'openai') return createOpenAIProvider(site)

  throw new Error(
    `[plugin-chat] 未找到 provider「${site.provider}」。请通过 app.use(ChatPlugin, { providers }) 注册。`
  )
}
