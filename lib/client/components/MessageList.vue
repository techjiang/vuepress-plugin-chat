<template>
  <div
    ref="list"
    class="chat-messages"
    role="log"
    aria-live="polite"
    aria-relevant="additions text"
    aria-label="对话记录"
  >
    <div v-if="!messages.length" class="chat-empty">
      <div class="chat-empty-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 3c5 0 9 3.6 9 8.1 0 4.4-4 8-9 8-1 0-2-.1-2.9-.4L5 21l1.2-3.4C4.2 16.2 3 13.8 3 11.1 3 6.6 7 3 12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
          <path d="M8.5 11h7M8.5 14h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
      </div>
      <p class="chat-empty-title">{{ options.persona.name }}</p>
      <p class="chat-empty-desc">{{ options.persona.greeting }}</p>
    </div>

    <MessageBubble
      v-for="message in messages"
      :key="message.id"
      :message="message"
      @remove="emit('remove', message.id)"
    />
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { useChat } from '../composables/useChat.js'
import MessageBubble from './MessageBubble.vue'

const props = defineProps({
  messages: { type: Array, default: () => [] }
})
const emit = defineEmits(['remove'])

const { options } = useChat()
const list = ref(null)

watch(
  () => [props.messages.length, props.messages[props.messages.length - 1]?.content],
  async () => {
    await nextTick()
    const el = list.value
    if (!el) return
    el.scrollTo?.({ top: el.scrollHeight, behavior: 'smooth' })
  },
  { deep: true }
)
</script>
