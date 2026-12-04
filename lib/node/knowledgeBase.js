import fs from 'node:fs'
import path from 'node:path'
import { tokenize } from '../shared/tokenize.js'
import { matchGlob } from './resolveOptions.js'

export { tokenize }

/** 去除 Markdown 语法与 HTML 标签，抽出可检索纯文本。 */
export function extractText(markdown) {
  if (typeof markdown !== 'string') return ''

  return markdown
    .replace(/```[\s\S]*?```/g, (block) => block.slice(3, -3).replace(/^\w+\n/, ''))
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}([-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 按段落聚合为带重叠的片段，优先保留段落完整性。 */
export function chunkText(text, size = 900, overlap = 120) {
  const clean = String(text || '').trim()
  if (!clean) return []

  if (clean.length <= size) return [clean]

  const paragraphs = clean
    .split(/\n{2,}|(?<=[。！？.!?])\s+/u)
    .map((p) => p.trim())
    .filter(Boolean)

  const chunks = []
  let current = ''

  const flush = () => {
    if (!current.trim()) return
    chunks.push(current.trim())
    const tail = current.slice(-overlap)
    current = overlap > 0 ? tail : ''
  }

  for (const paragraph of paragraphs) {
    if (paragraph.length > size) {
      // 超长段落按字符硬切，仍保留重叠。
      for (let i = 0; i < paragraph.length; i += size - overlap) {
        current += `${paragraph.slice(i, i + size)} `
        if (current.length >= size) flush()
      }
      continue
    }
    if (current.length + paragraph.length + 1 > size && current.length > 0) flush()
    current += `${paragraph} `
  }
  flush()

  return chunks.filter(Boolean).slice(0, 500)
}

/**
 * 构建轻量倒排索引（BM25 思路的简化版：tf-idf）。
 * @param {Array<{path:string,title?:string,content?:string,excerpt?:string,frontmatter?:object}>} pages
 */
export function buildKnowledgeIndex(pages, options = {}) {
  const {
    include = ['/**'],
    exclude = [],
    chunkSize = 900,
    chunkOverlap = 120,
    maxTermsPerChunk = 28
  } = options

  const chunks = []
  let pageCount = 0

  for (const page of pages || []) {
    const pagePath = typeof page.path === 'string' ? page.path : ''
    if (!pagePath || !matchGlob(pagePath, include) || matchGlob(pagePath, exclude)) continue
    if (page.frontmatter?.chatIndex === false) continue

    const raw = extractText(page.content || page.excerpt || '')
    // 短于 40 字的页面通常没有检索价值（导航页、标签页等）。
    if (raw.length < 40) continue

    const title = String(page.title || page.frontmatter?.title || pagePath)
    const pieces = chunkText(raw, chunkSize, chunkOverlap)
    if (!pieces.length) continue

    pageCount += 1
    for (let i = 0; i < pieces.length; i += 1) {
      chunks.push({
        id: `c${chunks.length}`,
        path: pagePath,
        title,
        section: i === 0 ? '' : `片段 ${i + 1}`,
        text: pieces[i]
      })
    }
  }

  const df = new Map()
  const tfMaps = []

  for (const chunk of chunks) {
    const tokens = tokenize(`${chunk.title} ${chunk.text}`)
    const tf = new Map()
    for (const token of tokens) tf.set(token, (tf.get(token) || 0) + 1)

    // 只保留权重最高的若干词，显著压缩索引体积。
    const top = [...tf.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, maxTermsPerChunk)

    const compact = new Map(top)
    tfMaps.push(compact)
    for (const term of compact.keys()) df.set(term, (df.get(term) || 0) + 1)
  }

  const total = chunks.length || 1
  const idf = {}
  for (const [term, count] of df) {
    idf[term] = Number(Math.log(1 + total / (1 + count)).toFixed(4))
  }

  const index = {}
  for (let i = 0; i < chunks.length; i += 1) {
    for (const [term, tf] of tfMaps[i]) {
      if (!index[term]) index[term] = []
      index[term].push([chunks[i].id, Number((tf * idf[term]).toFixed(4))])
    }
  }

  return {
    version: 1,
    builtAt: new Date().toISOString(),
    pageCount,
    chunkCount: chunks.length,
    chunks,
    idf,
    index
  }
}

/** 将索引写入 VuePress 临时目录，并通过 alias 暴露给客户端。 */
export function writeKnowledgeIndex(tempDir, index) {
  const target = path.join(tempDir, 'plugin-chat-knowledge.js')
  fs.mkdirSync(tempDir, { recursive: true })
  const payload = JSON.stringify(index)
  fs.writeFileSync(target, `export default ${payload}\n`, 'utf8')
  return target
}

/** 将序列化后的配置写入临时目录。 */
export function writeOptions(tempDir, options) {
  const target = path.join(tempDir, 'plugin-chat-options.js')
  fs.mkdirSync(tempDir, { recursive: true })
  fs.writeFileSync(target, `export default ${JSON.stringify(options, null, 2)}\n`, 'utf8')
  return target
}
