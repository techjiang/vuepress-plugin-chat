import knowledge from '@plugin-chat/knowledge'
import { tokenize } from '../../shared/tokenize.js'

/**
 * 基于构建期倒排索引的本地检索（无需向量库 / 无需联网）。
 * 返回按相关度排序的站点片段，供 prompt 注入与引用展示。
 */
export function retrieve(query, { topK = 4, minScore = 0.8, perPage = 2 } = {}) {
  const { index = {}, idf = {}, chunks = [] } = knowledge || {}
  const byId = new Map(chunks.map((chunk) => [chunk.id, chunk]))
  const tokens = [...new Set(tokenize(query))]
  if (!tokens.length) return []

  const scores = new Map()
  for (const token of tokens) {
    const postings = index[token]
    if (!postings) continue
    const weight = idf[token] ?? 1
    for (const [id, tf] of postings) {
      scores.set(id, (scores.get(id) || 0) + weight * tf)
    }
  }

  if (!scores.size) return []

  const pageCount = new Map()
  const results = []
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1])

  for (const [id, score] of ranked) {
    if (score < minScore) continue
    const chunk = byId.get(id)
    if (!chunk) continue
    const used = pageCount.get(chunk.path) || 0
    if (used >= perPage) continue
    pageCount.set(chunk.path, used + 1)
    results.push({ ...chunk, score: Number(score.toFixed(3)) })
    if (results.length >= topK) break
  }

  return results
}

/** 把检索片段拼成 system prompt 的「站点知识」段落。 */
export function formatKnowledge(hits) {
  if (!hits.length) return ''
  const body = hits
    .map(
      (hit, i) =>
        `[${i + 1}] 来源：${hit.title} (${hit.path})\n${hit.text}`
    )
    .join('\n\n')
  return `以下是本站内容片段，请优先依据它们回答；引用时标注来源编号：\n\n${body}`
}
