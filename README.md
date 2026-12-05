# Chat · `plugin-chat`

面向 VuePress / Vue 生态网站的高级人工智能聊天插件。

它不是一个「把聊天框浮在页面上」的玩具：插件把站点内容在**构建期**编译成可检索知识，运行时自动注入当前页面上下文，以 FAQ 优先、模型兜底的响应策略工作，并且把模型密钥严格留在服务端。开箱即用的 `mock` provider 让站点无需任何密钥就能预览完整交互。

- 包名：`plugin-chat`（展示名 Vue-Chat），npm：https://www.npmjs.com/package/plugin-chat
- 版本：`1.0.0`（变更记录见 [CHANGELOG.md](CHANGELOG.md)）
- 适配：VuePress 2（Node ≥ 18，npm 11；当前验证环境 Node 24 / VuePress 2.0.0-rc.33）
- 许可：Apache-2.0 · 科技酱
- 仓库：https://github.com/techjiang/vuepress-plugin-chat

---

## 1. 产品定位与目标用户

### 1.1 定位

| 维度 | 定位 |
| --- | --- |
| 形态 | VuePress 2 插件，零业务侵入，`plugins: [chat(...)]` 即接入 |
| 能力 | 文档问答 + 上下文理解 + 站内检索 + 多模态输入 + 可扩展 provider |
| 数据 | 构建期本地索引；运行时默认不向第三方发送整站内容 |
| 密钥 | 客户端只见同源相对路径，密钥只在服务端代理 |
| 体验 | 与 VuePress 主题变量同源，深浅色、桌面/移动端一致 |

### 1.2 目标用户

| 用户 | 诉求 | 插件对应能力 |
| --- | --- | --- |
| 开源项目文档维护者 | 让用户在文档内直接问「怎么开始」 | 页面感知上下文、构建期知识索引、建议问题 |
| 企业知识库 / 内部文档站 | 低延迟、可控成本、答案可溯源 | FAQ 本地命中、同源代理、引用链接 |
| 技术博客作者 | 零配置给读者一个「陪读助手」 | `mock` 演示模式、Frontmatter 定制建议 |
| 前端平台团队 | 复用同一套 UI，接入自研大模型 | Provider 接口、运行时 hooks、CSS 变量 |
| 无障碍要求严格的站点 | 键盘与读屏可用 | ARIA live region、焦点陷阱、减弱动效支持 |

### 1.3 设计原则

1. **零密钥可预览**：默认 `mock` provider，任何人都能先看到交互再接模型。
2. **不把密钥交给浏览器**：绝对路径 endpoint 直接被配置校验拒绝。
3. **知识本地化**：索引在构建期生成，检索不发网络请求，避免向量库运维成本。
4. **渐进增强**：FAQ 精确答 → 检索增强 → 模型生成，逐级降级。
5. **主题即用户**：样式全部基于 VuePress 主题 CSS 变量，不引入第二套视觉语言。

---

## 2. 核心功能

### 2.1 智能对话交互

- **流式输出**：解析 OpenAI 兼容 SSE（`data:` 帧、`[DONE]` 终止），逐字更新消息；同时兼容非流式 JSON 响应。
- **消息状态机**：`pending → streaming → done`，另有 `error` / `cancelled`，中途可点击停止按钮 `AbortController`。
- **安全 Markdown**：自研轻量渲染器，先转义 HTML 再解析标题/列表/引用/代码块/链接；`javascript:` 等不安全协议降级为 `#`。
- **上下文轮次窗口**：默认保留最近 8 轮，按字符预算裁剪，始终保留 system 与当前输入。
- **快捷键**：`Ctrl/⌘ + K` 开关面板，`Enter` 发送、`Shift + Enter` 换行。

### 2.2 上下文理解

- **页面感知**：自动读取 `usePageData()` 的标题、路径、`description`、大纲，拼入 system prompt。
- **会话记忆**：历史消息参与每轮请求，错误轮次不污染上下文。
- **检索增强**：构建期倒排索引（中文单字 + 二元组、英文词、tf-idf），运行时按查询词召回站点片段并注入 prompt。
- **预算控制**：`context.tokenBudget` 换算字符上限，防止长会话撑爆上下文窗口。
- **引用回链**：召回片段的页面标题与路径随回答展示，用户可跳回原文。

### 2.3 界面与主题无缝集成

- 通过 `clientConfigFile` + `rootComponents` 挂载，不要求用户改布局文件。
- CSS 变量优先取 `--vp-c-bg`、`--vp-c-text-1`、`--vp-c-brand-1`、`--vp-c-divider` 等 VuePress 主题变量，缺失时使用独立回退色板。
- 深浅色随 `html.dark` 自动切换；提供 `forced-colors` 与 `prefers-reduced-motion` 适配。
- 桌面浮窗可拖拽；宽度/高度/位置/类名均可配置。

### 2.4 开箱即用的配置体验

- 最小配置：`plugins: [chat()]` 即可运行（默认 `openai` + 同源代理路径）。
- 零配置预览：`plugins: [chat({ provider: 'mock' })]`。
- 所有配置都有合理默认值并提供类型声明 `lib/node/types.d.ts`。
- 配置在 Node 端统一规范化、裁剪范围、校验密钥安全。

### 2.5 可扩展接口与自定义能力

- **Provider 接口**：注册自定义模型后端，实现 `chat({ messages, signal, onToken, ... })`。
- **运行时 Hooks**：`beforeRequest` / `afterResponse` / `onError`，可注入审计、埋点、改写。
- **快捷动作**：`quickActions` 在面板中生成按钮，可「直接发送」或「填入输入框」。
- **单页退出索引**：Frontmatter `chatIndex: false`。
- **单页建议问题**：Frontmatter `chatSuggestions: [...]`。
- **样式覆盖**：`ui.className` + `--chat-*` 变量。

---

## 3. 差异化创新点

### 3.1 多模态交互

`features.multimodal` 打开后，用户可上传图片：浏览器端用 Canvas 压缩到最长边 1024px、JPEG 0.8、限制 12 MB，再以 `image_url` data URL 进入多模态消息。适合「截图报错 → 让助手定位文档」「流程图 → 解释步骤」等场景。`features.voice` 使用 Web Speech API 做语音听写，不支持的浏览器给出友好提示而非报错。

### 3.2 个性化知识库接入（本地优先）

不依赖向量数据库：构建期把 Markdown 剥标签、分块（默认 900 字符、120 重叠）、中英文混合分词、建 tf-idf 倒排表，写入 `.vuepress/.temp/plugin-chat-knowledge.js`；运行时按需加载到浏览器，查询时做加权召回。

- 可用 `knowledge.include/exclude` 精确控制哪些页面进入索引。
- `frontmatter.chatIndex: false` 可逐页退出。
- 支持站点级模型人格 `persona.instruction`，也可由页面 `description` 提供个性化上下文。

### 3.3 智能推荐

建议问题优先取当前页 `frontmatter.chatSuggestions`，回退到全局 `suggestions`。用户点击即发送，减少输入成本，同时把对话引导到本站能答好的问题。

### 3.4 自动化响应策略

FAQ 规则在**本地**先行匹配：完全包含得 1 分，否则按中文二元组/英文词覆盖率打分；超过阈值直接输出预设答案，不调用模型。适用于安装步骤、许可证、联系方式等高频且必须稳定的问答。命中规则可附带 `links`，在回答下方生成引用。规则未命中才走「检索增强 + 模型生成」，实现成本与体验的平衡。

### 3.5 安全默认值

- 配置层拒绝 `https://` 绝对 endpoint，从源头阻止密钥进入前端包。
- 参考代理提供 Origin 白名单、IP 限流、请求体大小限制、messages 数量裁剪。
- 模型输出先转义再渲染，链接协议白名单，上传图片大小与格式校验。

---

## 4. 典型使用场景

| 场景 | 用户动作 | 插件行为 |
| --- | --- | --- |
| 文档快速问答 | 在 API 页问「这个参数必填吗」 | 注入当前页标题/大纲 + 召回参数章节 → 模型回答并给出原文链接 |
| 新手引导 | 点击建议「如何快速开始」 | FAQ 命中 → 立即返回安装步骤，零延迟零费用 |
| 报错排查 | 上传报错截图 | 图片压缩后进入多模态消息，模型结合页面内容解释 |
| 移动阅读 | 手机上按 `Ctrl/⌘+K` 无效时点悬浮球 | 面板切换为全屏 `100dvh`，焦点自动进入输入框 |
| 企业私有化 | 站点指向 `/api/plugin-chat/chat` | 代理读取服务端 `OPENAI_API_KEY`，客户端永远看不到密钥 |
| 自研模型接入 | `app.use(ChatPlugin, { providers: { 'my-llm': ... } })` | 配置 `provider: 'my-llm'` 后走自定义流式实现 |

---

## 5. 整体架构与模块划分

```text
vuepress-plugin-chat/
├── lib/
│   ├── index.js                     # VuePress 插件入口：hooks / alias / clientConfigFile
│   ├── shared/
│   │   ├── constants.js             # 角色、状态、默认值
│   │   └── tokenize.js              # Node 与浏览器共用的中英文分词
│   ├── node/
│   │   ├── resolveOptions.js        # 配置规范化、glob 匹配、密钥安全校验
│   │   ├── knowledgeBase.js         # 抽取正文、分块、倒排索引、写临时模块
│   │   └── types.d.ts               # 公共类型声明
│   ├── client/
│   │   ├── clientConfig.js          # defineClientConfig：注册插件 + rootComponents
│   │   ├── index.js                 # ChatPlugin / useChat 等客户端导出
│   │   ├── config.js                # 构建期配置 + 运行时扩展合并
│   │   ├── composables/
│   │   │   ├── useChat.js           # 发送、FAQ 路由、检索、预算、hooks
│   │   │   └── useContext.js        # 页面上下文抽取
│   │   ├── store/chatStore.js       # 响应式消息状态与生命周期
│   │   ├── providers/
│   │   │   ├── index.js             # provider 解析（自定义 > 内置）
│   │   │   ├── openai.js            # OpenAI 兼容流式请求
│   │   │   └── mock.js              # 本地演示 provider
│   │   ├── utils/
│   │   │   ├── sse.js               # SSE / 非流式解析 + 超时
│   │   │   ├── retrieval.js         # 本地召回与 prompt 拼装
│   │   │   ├── faq.js               # 规则打分
│   │   │   ├── markdown.js          # 安全 Markdown 渲染
│   │   │   └── image.js             # 图片压缩为 data URL
│   │   ├── components/              # ChatWidget / Panel / List / Bubble / Input / Chips
│   │   └── styles/chat.css          # 主题变量、响应式、无障碍
│   └── server/proxy.js              # 同源代理参考实现（零依赖）
├── examples/docs/                   # 可运行示例站点
└── tests/                           # node:test 单元测试
```

### 5.1 数据流

```text
构建期：Markdown 页面 → extractText → chunkText → tokenize/tf-idf
        → .vuepress/.temp/plugin-chat-knowledge.js → alias @plugin-chat/knowledge

运行时：用户提问
        → FAQ 本地打分 ──命中──> 预设答案 + 引用（结束）
        │
        └─未命中→ 本地召回 → system prompt（人格 + 页面上下文 + 知识片段）
                  → provider.chat() → SSE 逐字 → 状态更新 → Markdown 渲染
                  → hooks.afterResponse
```

### 5.2 生命周期分工

| 层 | 职责 | 不具备的职责 |
| --- | --- | --- |
| Node 插件 | 配置校验、索引构建、临时模块、alias | 不处理用户消息 |
| 浏览器 | 交互、上下文、检索、渲染、hooks | 不持有密钥 |
| 服务端代理 | 鉴权、限流、转发上游 | 不做业务逻辑 |

---

## 6. 配置项设计

### 6.1 完整配置表

```js
import chat from 'plugin-chat'

export default {
  plugins: [
    chat({
      provider: 'openai',            // 'openai' | 'mock' | 自定义名称
      endpoint: '/api/plugin-chat/chat', // 必须同源相对路径
      model: 'gpt-4o-mini',
      temperature: 0.4,              // 0 ~ 2
      autoOpen: false,
      position: 'bottom-right',      // 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'（未知值回落右下角）
      timeout: 30000,                // 1000 ~ 300000 ms

      persona: {
        name: '站点智能助手',
        instruction: '你是本站助手，优先依据站点知识作答…',
        greeting: '你好！有什么可以帮你？',
        placeholder: '问我任何关于本站的问题…'
      },

      ui: {
        title: '站点智能助手',        // 窗口标题（助手名称）
        subtitle: '基于本站内容回答', // 标题下方简介
        icon: '',                    // 留空不显示图标；填 URL 才显示
        showStatusDot: false,        // 在线状态绿点，默认关闭
        buttonLabel: '智能问答',
        width: '380px',
        height: 'min(640px, 78vh)',
        showTimestamp: false,
        showSuggestions: true,
        allowDrag: true,
        theme: {
          // 全部可留空，留空即沿用 VuePress 主题变量
          primary: '',       // 品牌色 / 按钮底色
          onPrimary: '',     // 品牌色上的文字色
          bg: '',            // 面板背景
          bgSoft: '',        // 头部与输入区背景
          bgAlt: '',         // 气泡与代码块背景
          text: '',          // 主文字
          textMuted: '',     // 次级文字
          textFaint: '',     // 辅助文字
          border: '',        // 描边
          danger: '',        // 错误色
          success: '',       // 状态点颜色
          shadow: '',        // 阴影
          radius: '',        // 圆角
          fontFamily: '',    // 正文字体
          fontMono: ''       // 等宽字体
        },
        fab: {},                     // 悬浮按钮，见 6.5
        className: ''
      },

      context: {
        pageAware: true,
        maxHistory: 8,
        tokenBudget: 4000,
        includePageExcerpt: true
      },

      knowledge: {
        enabled: true,
        include: ['/**'],
        exclude: ['/archive/**', '/tags/**', '/category/**', '/404.html'],
        chunkSize: 900,
        chunkOverlap: 120,
        topK: 4,
        minScore: 0.8
      },

      features: {
        multimodal: false,
        voice: false,
        suggestions: true,
        faq: true,
        streaming: true,
        citations: true
      },

      faq: {
        threshold: 0.62,
        rules: [
          {
            match: ['如何安装', '安装插件'],
            answer: '运行 npm install plugin-chat 即可。',
            links: ['/guide/']
          }
        ]
      },

      suggestions: ['这个项目解决了什么问题？', '我该如何快速开始？'],
      headers: {}  // 传给代理的自定义请求头名称，值由代理从环境变量取
    })
  ]
}
```

### 6.2 Frontmatter

```yaml
---
description: 用于补充上下文的页面摘要
chatIndex: false          # 该页不进入知识索引
chatSuggestions:          # 该页专属建议问题
  - 这个 API 有哪些参数？
  - 能给我一个示例吗？
---
```

### 6.3 配置校验规则

| 规则 | 原因 |
| --- | --- |
| `endpoint` 不允许 `http(s)://` 绝对地址 | 防止 API Key 进入静态 bundle |
| `chunkOverlap < chunkSize` | 避免分块死循环，违反时自动降为 1/4 |
| `temperature ∈ [0,2]`、`timeout ∈ [1s,300s]` | 数值裁剪，避免异常请求 |
| FAQ 规则必须含 `match` 与 `answer` | 无效规则被过滤 |
| 函数不能出现在构建期配置中 | 通过运行时 `app.use` 注入 |

### 6.4 图标、状态点与底部署名

- 早期版本标题旁的**绿色圆点**只是「在线 / 就绪」状态装饰，不表示模型是否真正连通。按通用化要求，现在**默认不再显示**。
- **未配置 `ui.icon`**：标题区只显示助手名称与简介；**配置 `ui.icon` 为图片 URL 后**：标题旁才显示该图标。
- 如确实需要状态点，可显式设置 `ui.showStatusDot: true`，其颜色由 `ui.theme.success` 控制。
- 聊天面板底部固定显示 `Powered by 科技酱 & Vue-Chat`，分别链接到 `http://docs.asoe.cn` 与 `http://github.com/techjiang/vuepress-plugin-chat`。该署名不提供隐藏开关，保持通用与标准化。

### 6.5 悬浮按钮（FAB）配置

`ui.fab` 控制悬浮小按钮。**不配置时与旧版完全一致**：默认锁定**右下角**（距边缘 20px），胶囊形、实心品牌色、内置气泡图标 +「智能问答」文字。

方位说明：

- 顶层 `position` 与 `ui.fab.position` 均支持四角：`bottom-right`（默认）/ `bottom-left` / `top-right` / `top-left`，未知值自动回落右下角，绝不允许出现无锚点的悬空状态。
- `ui.fab.margin` 统一控制距视口四边的距离。
- `ui.allowDrag: true`（默认）时按钮可拖拽移动，拖拽作用于整个组件容器，**打开后的聊天面板会跟随按钮的当前位置**；窄屏（≤640px）面板固定全屏、忽略拖拽偏移。

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `label` | 跟随 `ui.buttonLabel`（默认「智能问答」） | 按钮文字，支持任意字符 |
| `ariaLabel` | 同 `label` | 读屏标签 |
| `position` | 跟随顶层 `position` | `bottom-right` / `bottom-left` / `top-right` / `top-left` |
| `margin` | `''`（20px） | 距视口边缘的距离，如 `'24px'` / `'1.5rem'`，四角通用 |
| `showIcon` | `true` | 是否显示图标 |
| `iconUrl` | `''` | 自定义图片图标 URL |
| `iconPath` | `''` | 自定义 SVG  `<path d="...">` |
| `iconText` | `''` | 字符图标（emoji、汉字等） |
| `showLabel` | `true` | 是否显示文字 |
| `shape` | `pill` | `pill` 胶囊 / `circle` 圆形 / `square` 圆角方形 |
| `variant` | `solid` | `solid` 实心 / `outline` 描边 / `ghost` 无底色 |
| `width` / `height` / `padding` / `radius` | `''` | 尺寸，留空沿用当前样式 |
| `fontSize` / `iconSize` | `''` | 文字与图标大小 |
| `background` / `color` / `borderColor` / `shadow` | `''` | 常态配色 |
| `hoverBackground` / `hoverColor` / `hoverTransform` / `hoverScale` | `''` / `''` / `translateY(-2px)` / `1` | 悬停效果 |
| `transition` | `''` | 过渡动画 |
| `pulse` / `glow` | `false` | 呼吸 / 发光效果 |
| `badge` | `''` | 右上角角标文字 |
| `offset` | `{ x: 0, y: 0 }` | 初始偏移，拖拽后以拖拽位置为准 |
| `className` | `''` | 自定义 CSS 类名，便于深度覆写 |

图标优先级：`iconUrl` > `iconText` > `iconPath` > 内置气泡图标。圆形按钮会自动隐藏文字，通常配合 `iconText` 或 `iconUrl` 使用。

示例：

```js
chat({
  ui: {
    fab: {
      label: '问 AI',
      iconText: '💬',
      shape: 'circle',
      variant: 'outline',
      background: '#123456',
      hoverScale: 1.15,
      pulse: true,
      badge: '3'
    }
  }
})
```

---

## 7. API 设计思路

### 7.1 组合式 API

```js
import { useChat } from 'plugin-chat/client'

// 必须在组件 setup 中调用
const chat = useChat()

await chat.send('这个插件怎么接入？', attachments)
chat.stop()
chat.reset()
chat.open()
chat.close()
chat.toggle()

chat.isOpen.value       // Ref<boolean>
chat.isLoading.value    // Ref<boolean>
chat.messages.value     // Ref<ChatMessage[]>
chat.suggestions.value  // Ref<string[]>
chat.quickActions.value // Ref<Array<{label,prompt,send}>>
chat.page.snapshot()    // 当前页面上下文
```

消息结构：

```ts
interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  status: 'pending' | 'streaming' | 'done' | 'error' | 'cancelled'
  attachments?: Array<{ type: 'image'; url: string; name?: string }>
  citations?: Array<{ title: string; path: string; score: number }>
  error?: string
}
```

### 7.2 运行时扩展

```js
// .vuepress/client.js
import { defineClientConfig } from 'vuepress/client'
import { ChatPlugin } from 'plugin-chat/client'

export default defineClientConfig({
  enhance({ app }) {
    app.use(ChatPlugin, {
      providers: {
        'my-llm': {
          name: 'my-llm',
          async chat({ messages, signal, onToken }) {
            // 返回完整文本；流式时逐段调用 onToken(delta, full)
            return '回答内容'
          }
        }
      },
      hooks: {
        beforeRequest(ctx) { /* ctx.page / ctx.messages / ctx.signal */ },
        afterResponse(ctx) { /* ctx.content 为完整回答 */ },
        onError(error, ctx) { /* 上报或降级 */ }
      },
      quickActions: [
        { label: '填入示例', prompt: '给我一个完整示例', send: false },
        { label: '总结本页', prompt: '总结当前页面要点' }
      ]
    })
  }
})
```

设计要点：构建期配置**只放可序列化数据**，运行时配置**只放函数与复杂对象**。两者在 `config.js` 中合并，互不污染。

### 7.3 服务端代理契约

请求：

```http
POST /api/plugin-chat/chat
Content-Type: application/json

{
  "model": "gpt-4o-mini",
  "temperature": 0.4,
  "stream": true,
  "messages": [{ "role": "system", "content": "..." }]
}
```

响应：`text/event-stream`（OpenAI 兼容增量帧）或 JSON。代理实现见 `lib/server/proxy.js`，可挂载到 Serverless / Express / Node HTTP。

要点：`OPENAI_API_KEY` 只存在于服务端；支持 `allowOrigins`、`rateLimit`；上游失败按状态码透传；模型由服务端强制决定，客户端传入的 `model` 会被忽略，避免调用方篡改计费档位。

---

## 8. 性能与可访问性

### 8.1 性能

| 措施 | 位置 | 效果 |
| --- | --- | --- |
| 索引构建期完成，运行时仅加载 JSON | `knowledgeBase.js` | 无在线向量化、无向量库 |
| 索引只保留每片段权重最高的 28 个词 | `buildKnowledgeIndex` | 显著压缩临时模块体积 |
| 页面正文短于 40 字跳过、单页最多 500 片段 | 同上 | 避免导航页/标签页污染索引 |
| 历史轮次 + 字符双层预算 | `useChat.js` | 控制 token 与费用 |
| 上传图片 Canvas 压缩 | `image.js` | 多模态请求体可控 |
| 单请求 `AbortController` + 超时 | `sse.js` | 避免请求堆积 |
| `fetchWithTimeout` 清理定时器与监听器 | `sse.js` | 无泄漏 |
| FAQ 本地命中直接返回 | `useChat.js` | 高频问题零网络延迟 |
| 消息区 `overscroll-behavior: contain` | `chat.css` | 滚动不穿透页面 |

### 8.2 可访问性

- 消息列表 `role="log"` + `aria-live="polite"` + `aria-relevant="additions text"`，读屏可播报新回答。
- 面板 `role="dialog"`，`Escape` 关闭，`Tab` 焦点陷阱，`onMounted` 自动聚焦输入框。
- 所有图标按钮有 `aria-label`，状态提示使用 `role="alert"` / `role="status"`。
- `:focus-visible` 使用品牌色描边，键盘路径清晰。
- 动效遵守 `prefers-reduced-motion`；高对比模式提供 `forced-colors` 规则。
- 正文对比度沿用 VuePress 主题的 `--vp-c-text-*` / `--vp-c-bg`，深浅色均满足 WCAG AA。
- 移动端面板为 `100dvh` 全屏，触控目标不小于 32px。

---

## 9. 安全设计

| 风险 | 防护 |
| --- | --- |
| API Key 泄露 | 配置层拒绝绝对 endpoint；密钥仅在代理环境变量 |
| 模型输出 XSS | `escapeHtml` 先转义，再解析 Markdown；链接协议白名单 |
| 恶意 Origin 调用代理 | `allowOrigins` 白名单 |
| 接口滥用 | 按 IP 滑动窗口限流，默认 20 次/分钟 |
| 超大请求 | 请求体 1 MB 上限、messages 截断至 30 条 |
| 超大图片上传 | 12 MB 校验 + 最长边压缩到 1024px |
| 索引包含敏感页 | `knowledge.exclude` 与 `chatIndex: false` |

---

## 10. 开发落地与路线图

### 10.1 当前状态（v1.0.0，已发布 npm）

已交付：

- Node 插件入口、配置规范化、构建期知识索引与临时模块
- 客户端完整交互链路（流式、FAQ、检索、上下文、多模态、语音）
- 6 个 Vue 组件 + 主题化/无障碍样式
- 同源代理参考实现、示例站点、类型声明
- **35 项测试全部通过**（含 4 项代理端到端：mock OpenAI SSE 上游 + 真 HTTP 请求，验证多段流、鉴权头、模型强制、上游错误透传、历史截断、Origin 拦截）
- **示例站点完整构建通过**（VuePress `success VuePress build completed`，3 个页面全部渲染）
- **浏览器实测通过**：FAQ 命中流式作答、mock provider 流式作答并带本地检索引用、深浅色、480px 全屏、`Ctrl/⌘+K` 开关；无图标/配置图标两种标题状态、悬浮按钮默认态与自定义态（圆形/描边/字符图标/角标）、底部署名均已截图确认
- **键盘与多模态巡检**：`Esc` 关闭、`Tab` 焦点陷阱首尾双向回绕（面板内 9 个可聚焦元素）、`role="dialog"` 与自动聚焦均正常；800×600 PNG 经 Canvas 压缩为 JPEG 后随消息发送并渲染；语音识别启动/停止与 aria 标签切换正常
- **定位实测**：默认右下角 20px/20px 精确锁定；`top-left` 与 `margin: 40px` 配置生效；拖拽后按钮与面板整体同步移动；窄屏（480px）按钮右下 16px、面板全屏

说明：VuePress `2.0.0-rc.33` 的 Vite bundler 在本机 SSR 阶段会报 `Cannot find package '@internal/routes'`；已用**不含本插件的最小站点**复现同一错误，确认是上游 Vite SSR 外部化问题，与插件无关。示例站已改用 `@vuepress/bundler-webpack`，构建全绿。生产站若坚持用 Vite bundler，请先在目标环境验证该上游问题是否已修复。

实测中修复的问题：

1. 插件自带的 `clientConfig` 与用户 `client.js` 都调用 `app.use(ChatPlugin)` 时，Vue 会提示插件重复应用并导致页面挂载异常；现改为插件内部直接调用 `ChatPlugin.install()`，用户的 `app.use()` 仍可正常注册运行时 hooks/providers。
2. 代理原本允许客户端 `model` 覆盖服务端配置，与文档约定不符；现改为服务端强制。
3. 语音停止原先只依赖 `onend` 回调复位，部分浏览器不触发该回调会卡在「停止语音输入」状态；现改为乐观复位 + `start()/stop()` 异常兜底。
4. 视觉隐藏的文件选择框会进入 Tab 序列，键盘用户会聚焦到不可见元素；已加 `tabindex="-1"`，并由「添加图片」按钮代理触发。

### 10.2 建议落地阶段

| 阶段 | 内容 | 验收标准 |
| --- | --- | --- |
| P0 基线 | 锁定可用的 bundler 与 VuePress 版本，跑通示例站 SSR 与浏览器预览 | ✅ `docs:build` 全绿、页面可见悬浮球 |
| P1 集成 | 接入真实代理与模型，验证流式、停止、超时、错误文案 | 部分完成：mock 上游全链路 E2E 已通过，真实 OpenAI 密钥未接入 |
| P2 质量 | 桌面/480px/深色截图自证；键盘与读屏巡检 | 截图、`Esc`/`Tab`、图片/语音已实测；读屏待专项巡检 |
| P3 增强 | 增量索引缓存、检索结果重排、会话持久化（可选） | 大型文档站构建时间可接受 |
| P4 发布 | 语义化版本、CHANGELOG、npm 发布、示例站上线 | ✅ v1.0.0 已发布 npm，CI 全绿 |

### 10.3 验收清单

- [x] `npm test` 全绿
- [x] `npm run docs:build` 成功（webpack bundler）
- [x] `mock` 模式下流式输出、FAQ 命中、建议点击均正常
- [x] 代理链路：mock 上游流式转发、鉴权头、模型强制、限流/Origin 拦截均有测试；真实密钥未接入
- [x] 桌面 / 480px / 深色三种状态截图无错位
- [x] 键盘：`Ctrl/⌘+K` 开关、`Esc` 关闭、`Tab` 焦点陷阱首尾回绕均已实测
- [x] 图片上传压缩与语音启动/停止已浏览器实测
- [ ] 读屏软件专项巡检、真实 OpenAI 上游联调

---

## 11. 快速开始

```bash
# 1. 安装
npm install plugin-chat

# 2. 配置（最小可用：mock，无需密钥）
# .vuepress/config.js
import chat from 'plugin-chat'

export default {
  plugins: [chat({ provider: 'mock' })]
}

# 3. 本地运行示例站（在项目根目录执行）
npm run docs:install
npm run docs:dev

# 4. 运行测试
npm test
```

接入真实模型时：部署 `lib/server/proxy.js`、设置 `OPENAI_API_KEY`、把配置改为 `provider: 'openai', endpoint: '/api/plugin-chat/chat'`。

---

## 12. 目录与命令速查

| 命令 | 作用 |
| --- | --- |
| `npm test` | 运行 35 项测试（含代理端到端） |
| `npm run lint` | Node 入口语法检查 |
| `npm run docs:install` | 把本地插件装入示例站（首次或修改 `lib/` 后执行） |
| `npm run docs:dev` | 启动示例站（根目录即可，等价于 `cd examples && npm run docs:dev`） |
| `npm run docs:build` | 构建示例站 |
| `PLUGIN_CHAT_DEBUG=1 npm run docs:build` | 输出索引页数与片段数 |

关键文件：`lib/index.js`（插件入口）、`lib/node/knowledgeBase.js`（索引）、`lib/client/composables/useChat.js`（核心链路）、`lib/server/proxy.js`（密钥隔离）、`lib/client/styles/chat.css`（主题与无障碍）。

---

## 13. 作者信息

- 作者：科技酱
- 作者描述：同一个世界，同一个互联网！
- 科技酱的技术文档：https://docs.asoe.cn
- GitHub：https://github.com/techjiang/
- 哔哩哔哩：https://space.bilibili.com/1768832152
- 邮箱：official@tech.asoe.cn
- 玲珑：https://forums.asoe.cn/
- QQ群：291974598
- QQ群②：474819022
- QQ群③：631167288

---

## 14. 发布到 VuePress 官方市场

规范来源：https://marketplace.vuejs.press/zh/reference/contributing.html

官方市场通过 PR 收录插件，步骤：

1. Fork https://github.com/vuepress/marketplace
2. 编辑 `config/plugins/feature.json`（AI 聊天属于「新功能」类），把条目加到**对应列表末尾**
3. 提交并推送分支，向 `vuepress/marketplace` 发起 PR
4. PR 正文需包含规范要求的四条声明（见下方模板）

条目内容（`source` 指向仓库根目录即可；包名的 `vuepress-plugin` 搜索能力由 `package.json` 的 keywords 提供）：

```json
{
  "name": "plugin-chat",
  "icon": "comment-dots",
  "desc": {
    "/": "Advanced AI chat plugin for VuePress with contextual understanding, local site knowledge retrieval and multimodal input.",
    "/zh/": "面向 VuePress 的高级 AI 聊天插件，支持上下文理解、站内知识检索与多模态输入。"
  },
  "source": "techjiang/vuepress-plugin-chat",
  "url": {
    "/": "github.com/techjiang/vuepress-plugin-chat",
    "/zh/": "github.com/techjiang/vuepress-plugin-chat"
  }
}
```

PR 正文模板：

```text
我的作品是 VuePress 2 的插件或主题，或与 VuePress 2 相关的工具。
我的作品是开源的，并处于 Apache-2.0 协议下。
我已经建立了关于我的工作的详细文档，因此其他人可以了解如何使用它。
我的工作现在可以配合最新的 VuePress 2 版本，我将继续支持以后的 VuePress 2 版本。
我保证如果我放弃我的项目，我会打开另一个 PR 来删除它。
```

注意：市场会移除与最新 VuePress 主版本不兼容或文档失效的插件；本插件当前基于 VuePress 2.0.0-rc.33 验证，正式版发布后应重新验证并更新此文档。若需申请 `vuejs.press` 子域，按规范在 `config/vuejs.press.zone` 追加一行（本插件名对应 `plugin-chat`），并保证该子域只放文档内容。

---

Apache-2.0 © 科技酱 · 同一个世界，同一个互联网！
