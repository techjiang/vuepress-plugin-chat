const HTML_ESCAPE = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}

export function escapeHtml(input) {
  return String(input ?? '').replace(/[&<>"']/g, (char) => HTML_ESCAPE[char])
}

function safeUrl(input) {
  const url = String(input || '').trim()
  if (/^(https?:\/\/|\/|#|mailto:)/i.test(url)) return escapeHtml(url)
  return '#'
}

function inline(text) {
  // 先转义，再处理行内标记；代码片段用占位符隔离，避免被加粗/链接二次解析。
  const codes = []
  let out = escapeHtml(text)

  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`)
    return `\u0000CODE${codes.length - 1}\u0000`
  })

  out = out
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) =>
      `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')

  out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, index) => codes[Number(index)] || '')
  return out
}

/**
 * 轻量 Markdown → HTML 渲染器。
 * 仅支持聊天场景常用语法；先转义 HTML，避免模型输出造成 XSS。
 */
export function renderMarkdown(source) {
  const lines = String(source ?? '').split(/\r?\n/)
  const html = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]

    if (/^\s*```/.test(line)) {
      const language = line.trim().slice(3).trim().replace(/[^\w+-]/g, '')
      const body = []
      index += 1
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        body.push(lines[index])
        index += 1
      }
      index += 1
      html.push(
        `<pre class="chat-code"${language ? ` data-lang="${escapeHtml(language)}"` : ''}>` +
          `<code>${escapeHtml(body.join('\n'))}</code></pre>`
      )
      continue
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/)
    if (heading) {
      const level = Math.min(heading[1].length + 1, 6)
      html.push(`<h${level} class="chat-heading">${inline(heading[2])}</h${level}>`)
      index += 1
      continue
    }

    if (/^\s*>\s?/.test(line)) {
      const body = []
      while (index < lines.length && /^\s*>\s?/.test(lines[index])) {
        body.push(lines[index].replace(/^\s*>\s?/, ''))
        index += 1
      }
      html.push(`<blockquote>${inline(body.join(' '))}</blockquote>`)
      continue
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/)
    const ordered = line.match(/^\s*\d+\.\s+(.+)$/)
    if (unordered || ordered) {
      const tag = unordered ? 'ul' : 'ol'
      const pattern = unordered ? /^\s*[-*+]\s+(.+)$/ : /^\s*\d+\.\s+(.+)$/
      const items = []
      while (index < lines.length) {
        const match = lines[index].match(pattern)
        if (!match) break
        items.push(`<li>${inline(match[1])}</li>`)
        index += 1
      }
      html.push(`<${tag}>${items.join('')}</${tag}>`)
      continue
    }

    if (!line.trim()) {
      index += 1
      continue
    }

    const paragraph = []
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^\s*(```|#{1,6}\s|>\s?|[-*+]\s|\d+\.\s)/.test(lines[index])
    ) {
      paragraph.push(lines[index].trim())
      index += 1
    }
    if (paragraph.length) html.push(`<p>${inline(paragraph.join(' '))}</p>`)
    else index += 1
  }

  return html.join('\n')
}
