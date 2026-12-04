const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'you', 'your', 'are', 'was',
  'will', 'can', 'into', 'how', 'what', 'when', 'where', 'which', 'about', 'not',
  '的', '了', '和', '是', '在', '有', '与', '及', '或', '一个', '我们', '你们', '可以'
])

/**
 * 中英文混合分词：英文按词，中文按单字 + 二元组。
 * Node 构建期与浏览器运行时共用，保证检索词与索引词一致。
 */
export function tokenize(text) {
  const normalized = String(text || '').toLowerCase()
  const tokens = []

  for (const match of normalized.matchAll(/[a-z][a-z0-9_+#.-]{1,31}/g)) {
    if (!STOP_WORDS.has(match[0])) tokens.push(match[0])
  }

  for (const run of normalized.match(/[\u3400-\u9fff]+/g) || []) {
    for (let i = 0; i < run.length; i += 1) {
      const single = run[i]
      if (!STOP_WORDS.has(single)) tokens.push(single)
      if (i + 1 < run.length) {
        const bigram = run.slice(i, i + 2)
        if (!STOP_WORDS.has(bigram)) tokens.push(bigram)
      }
    }
  }

  return tokens
}
