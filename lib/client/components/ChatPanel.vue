<template>
  <section
    ref="panel"
    class="chat-panel"
    role="dialog"
    aria-modal="false"
    :aria-label="options.ui.title"
    :style="{ '--chat-panel-width': options.ui.width, '--chat-panel-height': options.ui.height }"
    @keydown="onKeydown"
  >
    <header class="chat-panel-header">
      <div class="chat-heading">
        <img v-if="iconSrc" class="chat-title-icon" :src="iconSrc" alt="" aria-hidden="true" />
        <span v-else-if="options.ui.showStatusDot" class="chat-status-dot" aria-hidden="true" />
        <div>
          <strong class="chat-title">{{ options.ui.title }}</strong>
          <small class="chat-subtitle">{{ options.ui.subtitle }}</small>
        </div>
      </div>
      <div class="chat-header-actions">
        <button type="button" class="chat-icon-btn" aria-label="清空对话" title="清空对话" @click="reset">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button type="button" class="chat-icon-btn" aria-label="关闭对话" title="关闭" @click="close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </header>

    <MessageList :messages="messages" @remove="remove" />

    <SuggestionChips v-if="suggestions.length" :items="suggestions" @select="send" />

    <div v-if="quickActions.length" class="chat-suggestions" role="group" aria-label="快捷动作">
      <button
        v-for="action in quickActions"
        :key="action.label"
        type="button"
        class="chat-chip"
        @click="runQuickAction(action)"
      >
        {{ action.label }}
      </button>
    </div>

    <p v-if="error" class="chat-error" role="alert">
      {{ error.message || error }}
    </p>

    <ChatInput />

    <footer class="chat-footer">
      Powered by
      <a href="http://docs.asoe.cn" target="_blank" rel="noopener noreferrer">科技酱</a>
      &amp;
      <a href="http://github.com/techjiang/vuepress-plugin-chat" target="_blank" rel="noopener noreferrer">Vue-Chat</a>
    </footer>
  </section>
</template>

<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useChat } from '../composables/useChat.js'
import ChatInput from './ChatInput.vue'
import MessageList from './MessageList.vue'
import SuggestionChips from './SuggestionChips.vue'

const { messages, suggestions, quickActions, options, error, send, reset, remove, close, setDraft } = useChat()
const panel = ref(null)
const iconSrc = computed(() => options.ui.icon || '')

function runQuickAction(action) {
  if (action.send === false) setDraft(action.prompt)
  else send(action.prompt)
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
    return
  }
  if (event.key !== 'Tab') return

  // 轻量焦点陷阱：保证键盘用户不会 Tab 到面板背后的页面。
  const focusable = panel.value?.querySelectorAll(
    'button:not([disabled]), textarea:not([disabled]), a[href], input:not([disabled])'
  )
  if (!focusable?.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

onMounted(() => {
  nextTick(() => panel.value?.querySelector('textarea')?.focus())
})
</script>
