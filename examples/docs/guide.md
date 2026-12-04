---
title: 接入指南
description: 把 plugin-chat 接入真实模型，并配置知识库、钩子与快捷动作。
chatSuggestions:
  - 怎么接入真实模型？
  - 密钥放在哪里才安全？
---

# 接入指南

## 1. 安装

```bash
npm install plugin-chat
```

## 2. 配置插件

```js
import chat from 'plugin-chat'

export default {
  plugins: [
    chat({
      provider: 'openai',
      endpoint: '/api/plugin-chat/chat',
      knowledge: { enabled: true },
      features: { multimodal: true }
    })
  ]
}
```

## 3. 部署同源代理

复制 `lib/server/proxy.js` 到你的 Serverless 函数或 Node 服务，并设置环境变量 `OPENAI_API_KEY`。客户端永远只看到相对路径。

## 4. 扩展运行时能力

在 `.vuepress/client.js` 中注册自定义 provider、钩子与快捷动作：

```js
import { defineClientConfig } from 'vuepress/client'
import { ChatPlugin } from 'plugin-chat/client'

export default defineClientConfig({
  enhance({ app }) {
    app.use(ChatPlugin, {
      hooks: {
        onError(error) {
          console.warn(error)
        }
      }
    })
  }
})
```
