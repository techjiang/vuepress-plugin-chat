/**
 * 插件共享常量。Node 端与浏览器端均可安全引入（无 Node 专有 API）。
 */

export const PLUGIN_NAME = 'plugin-chat'

export const DEFAULT_TITLE = '站点智能助手'

export const DEFAULT_PLACEHOLDER = '问我任何关于本站的问题…'

export const DEFAULT_GREETING =
  '你好！我是本站的智能助手。你可以问我文档里的内容，也可以让我帮你定位 API 或示例。'

/** 默认建议问题，站点可通过 frontmatter.chatSuggestions 覆盖。 */
export const DEFAULT_SUGGESTIONS = [
  '这个项目解决了什么问题？',
  '我该如何快速开始？',
  '有哪些配置项？'
]

/** 客户端角色标识。 */
export const ROLE = Object.freeze({
  USER: 'user',
  ASSISTANT: 'assistant',
  SYSTEM: 'system'
})

/** 消息生命周期状态。 */
export const MESSAGE_STATUS = Object.freeze({
  PENDING: 'pending',
  STREAMING: 'streaming',
  DONE: 'done',
  ERROR: 'error',
  CANCELLED: 'cancelled'
})

/** 内置 provider 名称。 */
export const BUILTIN_PROVIDERS = Object.freeze(['openai', 'mock'])

/** 默认每次请求携带的最大历史轮数（一问一答算一轮）。 */
export const DEFAULT_MAX_HISTORY = 8

/** 默认上下文 token 预算的粗略字符换算：约 2.5 字符/token。 */
export const CHARS_PER_TOKEN = 2.5

/** 检索默认返回的片段数量。 */
export const DEFAULT_TOP_K = 4

/** 单个知识片段的最大字符数。 */
export const DEFAULT_CHUNK_SIZE = 900

/** 知识片段之间的重叠字符数。 */
export const DEFAULT_CHUNK_OVERLAP = 120
