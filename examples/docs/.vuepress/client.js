import { defineClientConfig } from 'vuepress/client'
import { ChatPlugin } from 'plugin-chat/client'

export default defineClientConfig({
  enhance({ app }) {
    // 运行时扩展可以包含函数：钩子、自定义 provider、快捷动作。
    app.use(ChatPlugin, {
      hooks: {
        beforeRequest(ctx) {
          if (typeof window !== 'undefined') {
            window.__lastChatPage = ctx.page.path
          }
        },
        onError(error) {
          console.warn('[plugin-chat] 演示站捕获错误：', error.message)
        }
      }
    })
  }
})
