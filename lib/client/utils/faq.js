import { tokenize } from '../../shared/tokenize.js'

function phraseScore(question, phrase) {
  const q = String(question || '').toLowerCase()
  const p = String(phrase || '').toLowerCase().trim()
  if (!p) return 0
  if (q.includes(p)) return 1

  const qTokens = new Set(tokenize(q))
  const pTokens = new Set(tokenize(p))
  if (!pTokens.size || !qTokens.size) return 0

  let hits = 0
  for (const token of pTokens) if (qTokens.has(token)) hits += 1
  return hits / pTokens.size
}

/**
 * 本地 FAQ 优先匹配：命中后直接返回预设答案，不调用大模型。
 * 既降低延迟与费用，也保证关键问答的稳定性。
 */
export function matchFaq(question, rules = [], threshold = 0.62) {
  let best = null
  let bestScore = 0

  for (const rule of rules) {
    for (const phrase of rule.match || []) {
      const score = phraseScore(question, phrase)
      if (score > bestScore) {
        bestScore = score
        best = rule
      }
    }
  }

  if (!best || bestScore < threshold) return null
  return { rule: best, score: Number(bestScore.toFixed(3)) }
}
