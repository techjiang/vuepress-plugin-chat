import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PLUGIN_NAME } from './shared/constants.js'
import { resolveOptions } from './node/resolveOptions.js'
import { buildKnowledgeIndex, writeKnowledgeIndex, writeOptions } from './node/knowledgeBase.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const clientConfig = path.join(here, 'client/clientConfig.js')

/**
 * VuePress 2 插件入口。
 *
 * @param {Record<string, any>} options 可 JSON 序列化的插件配置
 */
export default function chatPlugin(options = {}) {
  const resolved = resolveOptions(options)

  return {
    name: PLUGIN_NAME,

    // 函数类扩展（hooks / provider / 快捷动作）不经过这里，
    // 由用户在自己的客户端配置 enhance 中 app.use(ChatPlugin, runtimeOptions) 注入。
    clientConfigFile: clientConfig,

    alias: (app) => ({
      '@plugin-chat/options': app.dir.temp('plugin-chat-options.js'),
      '@plugin-chat/knowledge': app.dir.temp('plugin-chat-knowledge.js')
    }),

    async onPrepared(preparedApp) {
      const tempDir = preparedApp.dir.temp()
      // onPrepared 时目录可能尚未创建，写入函数内部会 mkdir。

      writeOptions(tempDir, resolved)

      if (!resolved.knowledge.enabled) {
        writeKnowledgeIndex(tempDir, {
          version: 1,
          builtAt: new Date().toISOString(),
          pageCount: 0,
          chunkCount: 0,
          chunks: [],
          idf: {},
          index: {}
        })
        return
      }

      const pages = preparedApp.pages.map((page) => ({
        path: page.path,
        title: page.title,
        excerpt: page.excerpt,
        content: page.content,
        frontmatter: page.frontmatter
      }))

      const index = buildKnowledgeIndex(pages, resolved.knowledge)
      writeKnowledgeIndex(tempDir, index)

      if (process.env.PLUGIN_CHAT_DEBUG) {
        // eslint-disable-next-line no-console
        console.info(
          `[plugin-chat] 已索引 ${index.pageCount} 页 / ${index.chunkCount} 个片段。`
        )
      }
    }
  }
}
