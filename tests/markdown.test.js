import assert from 'node:assert/strict'
import test from 'node:test'
import { escapeHtml, renderMarkdown } from '../lib/client/utils/markdown.js'

test('HTML 被转义，避免模型输出造成 XSS', () => {
  const html = renderMarkdown('<img src=x onerror=alert(1)>')
  assert.ok(html.includes('&lt;img'))
  assert.ok(!html.includes('<img src=x'))
  assert.equal(escapeHtml(`a&b"c`), 'a&amp;b&quot;c')
})

test('代码块与行内代码被正确渲染', () => {
  const html = renderMarkdown('```js\nconst a = 1 < 2\n```\n\n用 `npm i` 安装。')
  assert.ok(html.includes('<pre class="chat-code" data-lang="js">'))
  assert.ok(html.includes('const a = 1 &lt; 2'))
  assert.ok(html.includes('<code>npm i</code>'))
})

test('协议不安全的链接被降级为 #', () => {
  const html = renderMarkdown('[点我](javascript:alert(1))')
  assert.ok(html.includes('href="#"'))
  const safe = renderMarkdown('[文档](/guide/)')
  assert.ok(safe.includes('href="/guide/"'))
})

test('标题、列表与引用生成对应标签', () => {
  const html = renderMarkdown('## 小标题\n\n- 一\n- 二\n\n> 提示')
  assert.ok(html.includes('<h3 class="chat-heading">'))
  assert.ok(html.includes('<ul><li>一</li><li>二</li></ul>'))
  assert.ok(html.includes('<blockquote>提示</blockquote>'))
})
