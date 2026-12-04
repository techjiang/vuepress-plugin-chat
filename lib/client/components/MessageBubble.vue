<template>
  <article class="chat-message" :class="`chat-role-${message.role}`">
    <div class="chat-avatar" aria-hidden="true">
      {{ message.role === 'user' ? '我' : 'AI' }}
    </div>

    <div class="chat-message-body">
      <div class="chat-bubble" :class="{ 'chat-bubble-error': message.status === 'error' }">
        <div
          v-if="message.status === 'pending' && !message.content"
          class="chat-typing"
          role="status"
          aria-label="正在思考"
        >
          <i /><i /><i />
        </div>
        <!-- Markdown 已在 utils/markdown.js 中先转义再渲染 -->
        <div v-else class="chat-markdown" v-html="html" />

        <div v-if="message.attachments?.length" class="chat-attachments">
          <img
            v-for="(item, i) in message.attachments"
            :key="i"
            :src="item.url"
            :alt="item.name || '用户上传的图片'"
            loading="lazy"
            decoding="async"
          />
        </div>

        <p v-if="message.error" class="chat-message-error">{{ message.error }}</p>
      </div>

      <div v-if="message.citations?.length" class="chat-citations">
        <span class="chat-citations-label">参考</span>
        <a
          v-for="(citation, i) in message.citations"
          :key="`${citation.path}-${i}`"
          :href="resolvePath(citation.path)"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ citation.title }}
        </a>
      </div>

      <div class="chat-message-meta">
        <button
          v-if="message.role === 'assistant' && message.status === 'done' && message.content"
          type="button"
          class="chat-text-btn"
          @click="copy"
        >
          {{ copied ? '已复制' : '复制' }}
        </button>
        <time v-if="options.ui.showTimestamp" :datetime="new Date(message.createdAt).toISOString()">
          {{ new Date(message.createdAt).toLocaleTimeString() }}
        </time>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { withBase } from 'vuepress/client'
import { useChat } from '../composables/useChat.js'
import { renderMarkdown } from '../utils/markdown.js'

const props = defineProps({
  message: { type: Object, required: true }
})

const { options } = useChat()
const copied = ref(false)
const html = computed(() => renderMarkdown(props.message.content))

function resolvePath(path) {
  if (/^https?:\/\//i.test(path) || path.startsWith('#')) return path
  try {
    return withBase(path)
  } catch {
    return path
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(props.message.content)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1800)
  } catch {
    copied.value = false
  }
}
</script>
