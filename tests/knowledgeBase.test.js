import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildKnowledgeIndex,
  chunkText,
  extractText,
  tokenize
} from '../lib/node/knowledgeBase.js'

test('中英文混合分词产生单字与二元组', () => {
  const tokens = tokenize('VuePress 插件开发 Plugin Chat')
  assert.ok(tokens.includes('vuepress'))
  assert.ok(tokens.includes('插件'))
  assert.ok(tokens.includes('件开'))
  assert.equal(tokens.includes('的'), false)
})

test('extractText 移除标签、链接语法与代码块标记', () => {
  const text = extractText('# 标题\n\n**粗体** [链接](/a)\n\n```js\nconst a = 1\n```\n<p>HTML</p>')
  assert.ok(text.includes('标题'))
  assert.ok(text.includes('链接'))
  assert.ok(!text.includes('<p>'))
  assert.ok(!text.includes('```'))
})

test('chunkText 按段落切分并保留重叠', () => {
  const text = Array.from({ length: 40 }, (_, i) => `第${i}段内容用于测试分块。`).join('\n\n')
  const chunks = chunkText(text, 120, 20)
  assert.ok(chunks.length > 1)
  assert.ok(chunks.every((chunk) => chunk.length <= 130))
})

test('buildKnowledgeIndex 过滤页面并生成倒排索引', () => {
  const pages = [
    {
      path: '/guide/start',
      title: '快速开始',
      content: '## 安装\n\n使用 npm install plugin-chat 安装插件，然后配置 provider。'
    },
    {
      path: '/private/secret',
      title: '内部',
      content: '这段内容不应进入索引，因为它匹配了排除规则。'
    }
  ]
  const index = buildKnowledgeIndex(pages, {
    include: ['/guide/**'],
    exclude: ['/private/**'],
    chunkSize: 200,
    chunkOverlap: 20
  })

  assert.equal(index.pageCount, 1)
  assert.equal(index.chunks.length, 1)
  assert.equal(index.chunks[0].path, '/guide/start')
  assert.ok(index.index['plugin-chat'])
  assert.ok(index.idf['插件'] > 0)
})

test('frontmatter.chatIndex=false 可单页退出索引', () => {
  const index = buildKnowledgeIndex([
    {
      path: '/a',
      title: 'A',
      content: '这是一段足够长的可索引正文内容，用于验证退出机制。',
      frontmatter: { chatIndex: false }
    }
  ])
  assert.equal(index.chunkCount, 0)
})
