import type { App, Plugin } from 'vuepress/core'
import type { DefineComponent } from 'vue'

export interface FaqRule {
  /** 匹配关键词，任一命中即参与打分 */
  match: string[]
  answer: string
  /** 附带的站内链接 */
  links?: string[]
}

export interface ChatPluginOptions {
  /** openai | mock | 自定义 provider 名称 */
  provider?: string
  /** 同源代理路径，禁止填写带密钥的第三方绝对地址 */
  endpoint?: string
  model?: string
  temperature?: number
  autoOpen?: boolean
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  timeout?: number

  persona?: {
    name?: string
    instruction?: string
    greeting?: string
    placeholder?: string
  }

  ui?: {
    title?: string
    subtitle?: string
    icon?: string
    showStatusDot?: boolean
    buttonLabel?: string
    width?: string
    height?: string
    showTimestamp?: boolean
    showSuggestions?: boolean
    allowDrag?: boolean
    theme?: Partial<{
      primary: string
      onPrimary: string
      bg: string
      bgSoft: string
      bgAlt: string
      text: string
      textMuted: string
      textFaint: string
      border: string
      danger: string
      success: string
      shadow: string
      radius: string
      fontFamily: string
      fontMono: string
    }>
    fab?: {
      label?: string
      ariaLabel?: string
      position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
      /** 距视口边缘的距离，如 '24px' / '1.5rem'；默认 20px */
      margin?: string | 'top-right' | 'top-left'
      showIcon?: boolean
      iconUrl?: string
      iconPath?: string
      iconText?: string
      showLabel?: boolean
      shape?: 'pill' | 'circle' | 'square'
      variant?: 'solid' | 'outline' | 'ghost'
      width?: string
      height?: string
      padding?: string
      radius?: string
      fontSize?: string
      iconSize?: string
      background?: string
      color?: string
      borderColor?: string
      shadow?: string
      hoverBackground?: string
      hoverColor?: string
      hoverTransform?: string
      hoverScale?: number
      transition?: string
      pulse?: boolean
      glow?: boolean
      badge?: string
      className?: string
      offset?: { x?: number; y?: number }
    }
    className?: string
  }

  context?: {
    pageAware?: boolean
    maxHistory?: number
    tokenBudget?: number
    includePageExcerpt?: boolean
  }

  knowledge?: {
    enabled?: boolean
    include?: string[]
    exclude?: string[]
    chunkSize?: number
    chunkOverlap?: number
    topK?: number
    minScore?: number
  }

  features?: {
    multimodal?: boolean
    voice?: boolean
    suggestions?: boolean
    faq?: boolean
    streaming?: boolean
    citations?: boolean
  }

  faq?: {
    rules?: FaqRule[]
    threshold?: number
  }

  suggestions?: string[]
  headers?: Record<string, string>
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  status: 'pending' | 'streaming' | 'done' | 'error' | 'cancelled'
  attachments?: Array<{ type: 'image'; url: string; name?: string }>
  citations?: Array<{ title: string; path: string; score: number }>
  error?: string
}

export interface ChatRequestContext {
  messages: ChatMessage[]
  page: { path: string; title: string; excerpt: string }
  signal: AbortSignal
}

export interface ChatProvider {
  name: string
  chat(input: {
    messages: Array<{ role: string; content: any }>
    signal: AbortSignal
    model: string
    temperature: number
    onToken?: (delta: string, full: string) => void
  }): Promise<string>
}

export interface RuntimeOptions {
  /** 注册自定义 provider，key 与配置中的 provider 对应 */
  providers?: Record<string, ChatProvider>
  /** 请求生命周期钩子 */
  hooks?: {
    beforeRequest?: (ctx: ChatRequestContext) => void | Promise<void>
    afterResponse?: (ctx: ChatRequestContext & { content: string }) => void | Promise<void>
    onError?: (error: Error, ctx?: ChatRequestContext) => void
  }
  /** 快捷动作：点击后把文本填入输入框或直接发送 */
  quickActions?: Array<{ label: string; prompt: string; send?: boolean }>
  /** 站点页面元数据映射，用于生成引用链接 */
  pageMap?: Record<string, string>
}

export interface ChatApi {
  send(text: string, attachments?: ChatMessage['attachments']): Promise<void>
  stop(): void
  reset(): void
  open(): void
  close(): void
  toggle(): void
  readonly isOpen: boolean
  readonly isLoading: boolean
  readonly messages: ChatMessage[]
}

export declare function useChat(): ChatApi

export declare const ChatWidget: DefineComponent<{}, {}, any>

export declare const ChatPlugin: {
  install(app: any, options?: RuntimeOptions): void
}

declare const chatPlugin: (options: ChatPluginOptions, app: App) => Plugin
export default chatPlugin
