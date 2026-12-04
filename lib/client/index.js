import ChatWidget from './components/ChatWidget.vue'
import { mergeRuntimeOptions } from './config.js'

/**
 * Vue 插件：注册组件并合并运行时扩展（hooks / providers / quickActions）。
 * 构建期配置由 clientConfig.js 自动传入，用户可在自己的客户端配置中再次 app.use。
 */
export const ChatPlugin = {
  install(app, options = {}) {
    mergeRuntimeOptions(options)
    if (!app.__pluginChatInstalled) {
      app.__pluginChatInstalled = true
      app.component('ChatWidget', ChatWidget)
    }
  }
}

export { useChat } from './composables/useChat.js'
export { usePageContext } from './composables/useContext.js'
export { getSiteOptions, getRuntimeOptions } from './config.js'
export { ChatWidget }
