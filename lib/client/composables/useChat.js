import { computed } from 'vue'
import { CHARS_PER_TOKEN, MESSAGE_STATUS, ROLE } from '../../shared/constants.js'
import { getRuntimeOptions, getSiteOptions } from '../config.js'
import { resolveProvider } from '../providers/index.js'
import {
  addMessage,
  chatGetters,
  chatState,
  createMessage,
  removeMessage,
  resetMessages,
  setController,
  setDraft,
  setError,
  setLoading,
  setOpen,
  updateMessage
} from '../store/chatStore.js'
import { matchFaq } from '../utils/faq.js'
import { formatKnowledge, retrieve } from '../utils/retrieval.js'
import { usePageContext } from './useContext.js'

function sleep(ms, signal) {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener?.('abort', () => {
      clearTimeout(timer)
      resolve()
    }, { once: true })
  })
}

function buildMessages({ input, attachments, options, page, hits }) {
  const systemParts = [options.persona.instruction]

  if (options.context.pageAware) {
    systemParts.push(
      `当前页面：${page.title}（${page.path}）`,
      page.excerpt ? `页面摘要：${page.excerpt}` : '',
      page.headings?.length ? `页面大纲：${page.headings.join(' / ')}` : ''
    )
  }

  if (hits.length) systemParts.push(formatKnowledge(hits))

  const userContent =
    options.features.multimodal && attachments?.length
      ? [
          { type: 'text', text: input },
          ...attachments.map((item) => ({
            type: 'image_url',
            image_url: { url: item.url }
          }))
        ]
      : input

  const history = chatState.messages
    .filter((message) => message.role !== ROLE.SYSTEM)
    .slice(0, -2) // 排除本轮刚加入的 user / assistant 占位
    .filter((message) => message.status !== MESSAGE_STATUS.ERROR)
    .slice(-options.context.maxHistory * 2)
    .map((message) => ({ role: message.role, content: message.content }))
    .filter((message) => message.content)

  const messages = [
    { role: ROLE.SYSTEM, content: systemParts.filter(Boolean).join('\n\n') },
    ...history,
    { role: ROLE.USER, content: userContent }
  ]

  // 字符预算兜底：优先丢弃最早的历史轮次，始终保留 system 与当前输入。
  const limit = options.context.tokenBudget * CHARS_PER_TOKEN
  while (messages.length > 2 && JSON.stringify(messages).length > limit) {
    messages.splice(1, 1)
  }

  return messages
}

export function useChat() {
  const options = getSiteOptions()
  const runtime = getRuntimeOptions()
  const page = usePageContext()

  const suggestions = computed(() => {
    if (!options.features.suggestions || !options.ui.showSuggestions) return []
    return page.suggestions.value.length ? page.suggestions.value : options.suggestions
  })

  const quickActions = computed(() =>
    (runtime.quickActions || []).map((action) => ({
      label: action.label,
      prompt: action.prompt,
      send: action.send !== false
    }))
  )

  /** 发送消息。同一时刻只允许一个请求，重复调用会直接返回。 */
  async function send(text, attachments = []) {
    const input = String(text ?? '').trim()
    if ((!input && !attachments.length) || chatState.loading) return

    setError(null)
    setLoading(true)
    const controller = new AbortController()
    setController(controller)
    setDraft('')

    const userMessage = createMessage(ROLE.USER, input, {
      attachments: attachments.length ? attachments : undefined
    })
    const answerMessage = createMessage(ROLE.ASSISTANT, '', {
      status: MESSAGE_STATUS.PENDING,
      citations: []
    })
    addMessage(userMessage)
    addMessage(answerMessage)

    const requestContext = {
      messages: chatState.messages.slice(),
      page: page.snapshot(options.context.includePageExcerpt),
      signal: controller.signal
    }
    let full = ''

    const emitToken = (delta, accumulated) => {
      full = accumulated ?? full + delta
      updateMessage(answerMessage.id, {
        content: full,
        status: MESSAGE_STATUS.STREAMING
      })
    }

    try {
      await runtime.hooks?.beforeRequest?.(requestContext)

      // 自动化响应策略：FAQ 精确/模糊命中时不调用模型。
      const faqHit = options.features.faq
        ? matchFaq(input, options.faq.rules, options.faq.threshold)
        : null

      if (faqHit) {
        const answer = faqHit.rule.answer
        for (const char of answer) {
          if (controller.signal.aborted) break
          full += char
          emitToken(char, full)
          await sleep(8, controller.signal)
        }
        updateMessage(answerMessage.id, {
          content: full,
          status: controller.signal.aborted
            ? MESSAGE_STATUS.CANCELLED
            : MESSAGE_STATUS.DONE,
          citations: (faqHit.rule.links || []).map((link) => ({
            title: link,
            path: link,
            score: faqHit.score
          }))
        })
        return
      }

      const hits = options.knowledge.enabled
        ? retrieve(input, {
            topK: options.knowledge.topK,
            minScore: options.knowledge.minScore
          })
        : []

      if (options.features.citations && hits.length) {
        updateMessage(answerMessage.id, {
          citations: hits.map((hit) => ({
            title: hit.title,
            path: hit.path,
            score: hit.score
          }))
        })
      }

      const provider = resolveProvider()
      const messages = buildMessages({
        input,
        attachments,
        options,
        page: requestContext.page,
        hits
      })

      const answer = await provider.chat({
        messages,
        signal: controller.signal,
        model: options.model,
        temperature: options.temperature,
        onToken: options.features.streaming ? emitToken : undefined
      })

      full = String(answer || full || '（模型未返回内容）')
      updateMessage(answerMessage.id, {
        content: full,
        status: MESSAGE_STATUS.DONE
      })
      await runtime.hooks?.afterResponse?.({ ...requestContext, content: full })
    } catch (error) {
      if (error?.name === 'AbortError' || controller.signal.aborted) {
        updateMessage(answerMessage.id, {
          content: full || '已停止生成。',
          status: MESSAGE_STATUS.CANCELLED
        })
      } else {
        const message = error?.message || '未知错误'
        updateMessage(answerMessage.id, {
          content: full || '抱歉，回答失败。请稍后重试。',
          status: MESSAGE_STATUS.ERROR,
          error: message
        })
        setError(error)
        runtime.hooks?.onError?.(error, requestContext)
      }
    } finally {
      setLoading(false)
      setController(null)
    }
  }

  return {
    send,
    stop: () => {
      chatState.controller?.abort()
      setLoading(false)
    },
    reset: resetMessages,
    remove: removeMessage,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!chatState.open),
    setDraft,
    suggestions,
    quickActions,
    isOpen: chatGetters.isOpen,
    isLoading: chatGetters.isLoading,
    messages: chatGetters.messages,
    error: chatGetters.error,
    draft: chatGetters.draft,
    page,
    options
  }
}
