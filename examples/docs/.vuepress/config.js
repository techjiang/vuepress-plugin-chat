import { webpackBundler } from '@vuepress/bundler-webpack'
import { defaultTheme } from '@vuepress/theme-default'
import { defineUserConfig } from 'vuepress'
import chat from 'plugin-chat'

export default defineUserConfig({
  lang: 'zh-CN',
  title: 'plugin-chat 演示站',
  description: 'VuePress 高级人工智能聊天插件',
  bundler: webpackBundler(),
  theme: defaultTheme(),
  plugins: [
    chat({
      // 演示站使用 mock provider，零密钥即可体验流式交互。
      // 接入真实模型时改为 'openai' 并部署 lib/server/proxy.js。
      provider: 'mock',
      // 悬浮按钮默认锁定右下角（20px 边距）；支持四角方位与边距覆盖：
            persona: {
        name: '演示站助手',
        greeting: '你好！试着问我「如何快速开始」或「支持哪些配置」。'
      },
      ui: {
        title: 'Vue-Chat 助手',
        subtitle: '同一个世界，同一个互联网！',
        // 不设置 icon 时只显示标题；设置 URL 后才显示图标。
        // icon: '/logo.png',
        theme: {
          primary: '#2f7d5f'
        },
        // 悬浮按钮默认保持「智能问答」胶囊样式；需要时可按下面方式覆盖。
        // fab: {
        //   label: '问 AI',
        //   iconText: '💬',
        //   shape: 'circle',
        //   variant: 'outline',
        //   badge: '3',
        //   pulse: true
        // }
      },
      knowledge: { enabled: true },
      features: {
        multimodal: true,
        voice: true,
        suggestions: true,
        faq: true,
        citations: true
      },
      faq: {
        rules: [
          {
            match: ['如何快速开始', '快速开始'],
            answer: '在 VuePress 配置中 `plugins: [chat({ provider: "mock" })]`，刷新后点击右下角按钮即可。',
            links: ['/guide/']
          }
        ]
      },
      suggestions: ['如何快速开始？', '怎么接入真实模型？', '有哪些创新特性？']
    })
  ]
})
