# Changelog

本项目的所有重要变更都记录在此文件中。
格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.0.0] - 2026-12-05

首个稳定版本。

### 核心功能

- VuePress 2 插件入口：构建期解析配置、生成站内知识索引（tf-idf，零向量库依赖）
- 客户端聊天组件：悬浮按钮 + 可拖拽面板，深浅色跟随 VuePress 主题变量
- 流式对话（SSE 增量解析）、思考状态、停止生成、单请求超时
- FAQ 规则本地优先命中，零网络延迟
- 页面感知上下文：当前页标题 / 摘要 / 大纲 / 正文片段自动注入
- 站内知识检索增强，回答附带引用链接
- 多模态输入：图片上传（Canvas 压缩至最长边 1024px）
- 语音听写（Web Speech API，不支持的浏览器优雅降级）
- `mock` provider 开箱即用（零密钥体验完整链路）；`openai` provider 对接任意 OpenAI 兼容接口
- 扩展 API：自定义 provider、`beforeRequest` / `afterResponse` / `onError` 钩子、快捷动作（`useChat` / `ChatPlugin`）

### 配置能力

- 助手名称、简介、占位符、欢迎语可配置
- 标题图标：不配置不显示，配置 URL 后显示；`showStatusDot` 可选装饰点
- 15 个主题配色 / 字体变量，留空继承主题
- 悬浮按钮：文字、图标（URL / SVG path / 任意字符）、形状、样式变体、尺寸、配色、悬停、呼吸 / 发光、角标、偏移
- 方位：`position` 四角（未知值回落右下角）、`ui.fab.margin` 边距、拖拽整体移动（面板跟随）
- 面板：宽度 / 高度 / 建议开关 / 时间戳 / 自动打开 / 自定义类名

### 服务端与安全

- 零依赖同源代理参考实现 `lib/server/proxy.js`
- 密钥仅存在于服务端环境变量；配置层拒绝绝对 endpoint
- 模型由服务端强制，客户端 `model` 被忽略
- Origin 白名单、按 IP 滑动窗口限流（默认 20 次/分钟）、请求体 1 MB 上限、历史截断 30 条
- Markdown 渲染先转义再解析，链接协议白名单，防 XSS

### 质量与无障碍

- 35 项测试全通过（含 4 项代理端到端：mock 上游 SSE + 真 HTTP 请求）
- `role="dialog"` / `role="log"` / `aria-live` / 焦点陷阱（Esc 关闭、Tab 首尾回绕）/ 自动聚焦
- `prefers-reduced-motion` 与 `forced-colors` 支持，移动端 100dvh 全屏

### 署名

- 面板底部固定 `Powered by 科技酱 & Vue-Chat`（分别链接 docs.asoe.cn 与 GitHub 仓库）
- 作者：科技酱 <official@tech.asoe.cn>，文档 https://docs.asoe.cn

## [0.1.0] - 2026-12-04

内部开发版本（未发布到 npm）。
