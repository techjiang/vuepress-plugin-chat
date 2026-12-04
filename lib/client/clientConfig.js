import { defineClientConfig } from 'vuepress/client'
import options from '@plugin-chat/options'
import ChatWidget from './components/ChatWidget.vue'
import { ChatPlugin } from './index.js'

export default defineClientConfig({
  enhance({ app }) {
    // 直接调用 install，避免占用 Vue 的 installedPlugins，
    // 这样用户自己的 client.js 仍能安全地 app.use(ChatPlugin, runtimeOptions)。
    ChatPlugin.install(app, options)
  },
  // rootComponents 会被挂载到 VuePress 根节点，因此组件内可正常使用
  // usePageData / useRoute 等组合式 API。
  rootComponents: [ChatWidget]
})
