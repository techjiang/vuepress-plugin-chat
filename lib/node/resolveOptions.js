import {
  DEFAULT_CHUNK_SIZE,
  DEFAULT_CHUNK_OVERLAP,
  DEFAULT_GREETING,
  DEFAULT_MAX_HISTORY,
  DEFAULT_PLACEHOLDER,
  DEFAULT_SUGGESTIONS,
  DEFAULT_TITLE,
  DEFAULT_TOP_K
} from '../shared/constants.js'

const DEFAULT_ENDPOINT = '/api/plugin-chat/chat'

/** 可由 ui.theme 覆盖的 CSS 变量键，统一在这里收敛，避免散落魔法字符串。 */
export const THEME_KEYS = [
  'primary', 'onPrimary', 'bg', 'bgSoft', 'bgAlt',
  'text', 'textMuted', 'textFaint', 'border',
  'danger', 'success', 'shadow', 'radius',
  'fontFamily', 'fontMono'
]

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function pickString(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

function pickNumber(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function pickBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback
}

function pickStringArray(value, fallback) {
  if (!Array.isArray(value)) return [...fallback]
  return value.filter((item) => typeof item === 'string' && item.trim())
}

/**
 * 把用户配置规范化为可 JSON 序列化的对象。
 *
 * 注意：这里刻意不接收任何函数。VuePress 的 `define` / 临时模块无法承载函数，
 * 需要函数的能力（hooks、自定义 provider、快捷动作）统一通过客户端
 * `app.use(ChatPlugin, runtimeOptions)` 注入，见 README「运行时 API」。
 *
 * @param {Record<string, any>} raw
 * @returns {Record<string, any>}
 */
export function resolveOptions(raw = {}) {
  if (!isPlainObject(raw)) {
    throw new TypeError('[plugin-chat] 插件配置必须是普通对象。')
  }

  const provider = pickString(raw.provider, 'openai')
  const endpoint = pickString(raw.endpoint, DEFAULT_ENDPOINT)
  // 悬浮按钮锚定方位；未知值一律回落到右下角，避免 fixed 容器失去锚点。
  const POSITION_KEYS = ['bottom-right', 'bottom-left', 'top-right', 'top-left']
  const rawPosition = pickString(raw.position, 'bottom-right')
  const position = POSITION_KEYS.includes(rawPosition) ? rawPosition : 'bottom-right'

  // 静态站点绝不允许把密钥打进客户端包；只允许「同源相对路径」的代理地址。
  if (provider === 'openai' && /^https?:\/\//i.test(endpoint)) {
    throw new Error(
      '[plugin-chat] endpoint 必须是同源相对路径（例如 /api/plugin-chat/chat）。' +
        '请把 API Key 放在服务端代理中，参考 lib/server/proxy.js。'
    )
  }

  const knowledge = isPlainObject(raw.knowledge) ? raw.knowledge : {}
  const ui = isPlainObject(raw.ui) ? raw.ui : {}
  const themeRaw = isPlainObject(ui.theme) ? ui.theme : {}
  const fabRaw = isPlainObject(ui.fab) ? ui.fab : {}
  const context = isPlainObject(raw.context) ? raw.context : {}
  const features = isPlainObject(raw.features) ? raw.features : {}
  const personaRaw = isPlainObject(raw.persona) ? raw.persona : {}

  const resolved = {
    /** provider 标识：openai | mock | 用户自定义名称 */
    provider,
    /** 同源代理路径（provider=openai 时必填且只能为相对路径） */
    endpoint,
    /** 传给代理的模型名；代理可忽略并强制使用服务端配置 */
    model: pickString(raw.model, 'gpt-4o-mini'),
    temperature: pickNumber(raw.temperature, 0.4, 0, 2),
    /** 是否默认展开面板 */
    autoOpen: pickBoolean(raw.autoOpen, false),
    /** 悬浮按钮位置 */
    position,
    /** 请求超时（毫秒） */
    timeout: pickNumber(raw.timeout, 30000, 1000, 300000),

    persona: {
      name: pickString(personaRaw.name, DEFAULT_TITLE),
      // 自定义 system 提示词优先级最高；否则使用角色描述拼装。
      instruction: pickString(
        personaRaw.instruction,
        '你是当前网站的专业智能助手。回答要准确、简洁、可执行；优先依据提供的「站点知识」作答。' +
          '如果知识中没有答案，请明确说明并给出下一步建议，不要编造事实。'
      ),
      greeting: pickString(personaRaw.greeting, DEFAULT_GREETING),
      placeholder: pickString(personaRaw.placeholder, DEFAULT_PLACEHOLDER)
    },

    ui: {
      /** 窗口标题（助手名称） */
      title: pickString(ui.title, DEFAULT_TITLE),
      /** 标题下方简介 */
      subtitle: pickString(ui.subtitle, '基于本站内容回答'),
      /** 标题旁图标：留空则不显示；设置 URL 后才显示 */
      icon: typeof ui.icon === 'string' && ui.icon.trim() ? ui.icon.trim() : '',
      /** 是否显示在线状态绿点，默认关闭 */
      showStatusDot: pickBoolean(ui.showStatusDot, false),
      buttonLabel: pickString(ui.buttonLabel, '智能问答'),
      width: pickString(ui.width, '380px'),
      height: pickString(ui.height, 'min(640px, 78vh)'),
      showTimestamp: pickBoolean(ui.showTimestamp, false),
      showSuggestions: pickBoolean(ui.showSuggestions, true),
      allowDrag: pickBoolean(ui.allowDrag, true),
      /** 配色与字体覆盖；空字符串表示沿用 VuePress 主题变量 */
      theme: Object.fromEntries(
        THEME_KEYS.map((key) => [key, pickString(themeRaw[key], '')])
      ),
      /** 自定义 CSS 类名，便于站点覆写 */
      className: pickString(ui.className, ''),

      /**
       * 右下角悬浮按钮。默认外观与旧版完全一致：
       * 胶囊形、实心品牌色、内置气泡图标 +「智能问答」文字。
       */
      fab: {
        /** 按钮文字；未设置时沿用 ui.buttonLabel */
        label: pickString(fabRaw.label, pickString(ui.buttonLabel, '智能问答')),
        ariaLabel: pickString(fabRaw.ariaLabel, ''),
        position: POSITION_KEYS.includes(fabRaw.position) ? fabRaw.position : position,
        /** 距视口边缘的距离（四角通用） */
        margin: pickString(fabRaw.margin, ''),
        showIcon: pickBoolean(fabRaw.showIcon, true),
        /** 自定义图标：URL 图片 / SVG path 的 d / 任意字符（emoji、汉字等） */
        iconUrl: pickString(fabRaw.iconUrl, ''),
        iconPath: pickString(fabRaw.iconPath, ''),
        iconText: pickString(fabRaw.iconText, ''),
        showLabel: pickBoolean(fabRaw.showLabel, true),
        /** pill 胶囊 | circle 圆形 | square 圆角方形 */
        shape: ['pill', 'circle', 'square'].includes(fabRaw.shape) ? fabRaw.shape : 'pill',
        /** solid 实心 | outline 描边 | ghost 无底色 */
        variant: ['solid', 'outline', 'ghost'].includes(fabRaw.variant) ? fabRaw.variant : 'solid',
        width: pickString(fabRaw.width, ''),
        height: pickString(fabRaw.height, ''),
        padding: pickString(fabRaw.padding, ''),
        radius: pickString(fabRaw.radius, ''),
        fontSize: pickString(fabRaw.fontSize, ''),
        iconSize: pickString(fabRaw.iconSize, ''),
        background: pickString(fabRaw.background, ''),
        color: pickString(fabRaw.color, ''),
        borderColor: pickString(fabRaw.borderColor, ''),
        shadow: pickString(fabRaw.shadow, ''),
        hoverBackground: pickString(fabRaw.hoverBackground, ''),
        hoverColor: pickString(fabRaw.hoverColor, ''),
        hoverTransform: pickString(fabRaw.hoverTransform, 'translateY(-2px)'),
        hoverScale: pickNumber(fabRaw.hoverScale, 1, 0.5, 2),
        transition: pickString(fabRaw.transition, ''),
        pulse: pickBoolean(fabRaw.pulse, false),
        glow: pickBoolean(fabRaw.glow, false),
        badge: pickString(fabRaw.badge, ''),
        className: pickString(fabRaw.className, ''),
        offset: {
          x: Math.round(pickNumber(fabRaw.offset?.x, 0, -2000, 2000)),
          y: Math.round(pickNumber(fabRaw.offset?.y, 0, -2000, 2000))
        }
      }
    },

    context: {
      /** 是否把当前页面标题 / 摘要 / 大纲注入 system */
      pageAware: pickBoolean(context.pageAware, true),
      /** 最多携带多少轮历史消息 */
      maxHistory: Math.round(pickNumber(context.maxHistory, DEFAULT_MAX_HISTORY, 0, 50)),
      /** 上下文字符预算（约 2.5 字符 = 1 token） */
      tokenBudget: Math.round(pickNumber(context.tokenBudget, 4000, 256, 128000)),
      /** 是否包含当前页面正文片段 */
      includePageExcerpt: pickBoolean(context.includePageExcerpt, true)
    },

    knowledge: {
      enabled: pickBoolean(knowledge.enabled, true),
      /** 参与索引的页面路径 glob（构建期由 Node 端筛选） */
      include: pickStringArray(knowledge.include, ['/**']),
      exclude: pickStringArray(knowledge.exclude, [
        '/archive/**',
        '/tags/**',
        '/category/**',
        '/404.html'
      ]),
      chunkSize: Math.round(pickNumber(knowledge.chunkSize, DEFAULT_CHUNK_SIZE, 200, 4000)),
      chunkOverlap: Math.round(
        pickNumber(knowledge.chunkOverlap, DEFAULT_CHUNK_OVERLAP, 0, 800)
      ),
      /** 检索返回片段数 */
      topK: Math.round(pickNumber(knowledge.topK, DEFAULT_TOP_K, 1, 12)),
      /** 低于该相关度则跳过检索注入 */
      minScore: pickNumber(knowledge.minScore, 0.8, 0, 100)
    },

    features: {
      /** 图片上传（多模态） */
      multimodal: pickBoolean(features.multimodal, false),
      /** Web Speech 语音输入 */
      voice: pickBoolean(features.voice, false),
      /** 建议问题 */
      suggestions: pickBoolean(features.suggestions, true),
      /** FAQ 规则本地命中，命中则跳过 LLM 调用 */
      faq: pickBoolean(features.faq, true),
      /** 流式输出 */
      streaming: pickBoolean(features.streaming, true),
      /** 站内结果跳转引用 */
      citations: pickBoolean(features.citations, true)
    },

    /** FAQ 规则：{ match, answer, links? }，见 README */
    faq: {
      rules: Array.isArray(raw.faq?.rules)
        ? raw.faq.rules
            .filter((rule) => isPlainObject(rule) && typeof rule.answer === 'string')
            .map((rule) => ({
              match: pickStringArray(rule.match, []),
              answer: rule.answer,
              links: pickStringArray(rule.links, [])
            }))
            .filter((rule) => rule.match.length > 0)
        : [],
      /** 本地命中阈值 0~1，越高越严格 */
      threshold: pickNumber(raw.faq?.threshold, 0.62, 0.1, 1)
    },

    suggestions: pickStringArray(raw.suggestions, DEFAULT_SUGGESTIONS),

    /** 传递给代理的自定义请求头名称（值来自环境变量，避免写入前端） */
    headers: isPlainObject(raw.headers)
      ? Object.fromEntries(
          Object.entries(raw.headers)
            .filter(([, v]) => typeof v === 'string')
            .slice(0, 20)
        )
      : {}
  }

  if (resolved.knowledge.chunkOverlap >= resolved.knowledge.chunkSize) {
    resolved.knowledge.chunkOverlap = Math.max(
      0,
      Math.floor(resolved.knowledge.chunkSize / 4)
    )
  }

  return resolved
}

/**
 * 极简 glob 匹配，仅支持 `**`、`*`、`?`，足够覆盖知识库 include/exclude 场景。
 * 不引入 minimatch 以保持插件零运行时依赖。
 */
export function globToRegExp(glob) {
  let source = ''
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i]
    if (char === '*') {
      if (glob[i + 1] === '*') {
        source += '.*'
        i += 1
        if (glob[i + 1] === '/') {
          source += '/?'
          i += 1
        }
      } else {
        source += '[^/]*'
      }
    } else if (char === '?') {
      source += '[^/]'
    } else {
      source += char.replace(/[.+^${}()|[\]\\]/g, '\\$&')
    }
  }
  return new RegExp(`^${source}$`)
}

export function matchGlob(path, patterns) {
  return patterns.some((pattern) => globToRegExp(pattern).test(path))
}
