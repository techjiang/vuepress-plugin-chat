<template>
  <form class="chat-input" @submit.prevent="submit">
    <div v-if="attachments.length" class="chat-pending-files">
      <span v-for="(item, i) in attachments" :key="i" class="chat-pending-file">
        <img :src="item.url" :alt="item.name || '待发送图片'" />
        <button type="button" :aria-label="`移除 ${item.name || '图片'}`" @click="removeAttachment(i)">×</button>
      </span>
    </div>

    <div class="chat-input-row">
      <textarea
        ref="textarea"
        v-model="draftValue"
        rows="1"
        :placeholder="options.persona.placeholder"
        :disabled="isLoading.value"
        aria-label="输入消息"
        @input="autoGrow"
        @keydown.enter.exact.prevent="submit"
      />

      <div class="chat-input-actions">
        <template v-if="options.features.multimodal">
          <button type="button" class="chat-icon-btn" aria-label="添加图片" title="添加图片" @click="fileInput?.click()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM4 16l4.5-4.5 3 3L15 11l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /><circle cx="9" cy="9" r="1.3" fill="currentColor" /></svg>
          </button>
          <input ref="fileInput" class="chat-visually-hidden" type="file" accept="image/*" tabindex="-1" @change="onFile" />
        </template>

        <button
          v-if="options.features.voice"
          type="button"
          class="chat-icon-btn"
          :class="{ 'chat-listening': listening }"
          :aria-label="listening ? '停止语音输入' : '开始语音输入'"
          :title="listening ? '停止语音输入' : '开始语音输入'"
          @click="toggleVoice"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V7a3 3 0 0 1 3-3Zm-6 8a6 6 0 0 0 12 0M12 18v3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" /></svg>
        </button>

        <button
          v-if="isLoading.value"
          type="button"
          class="chat-send-btn chat-stop-btn"
          aria-label="停止生成"
          title="停止生成"
          @click="stop"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor" /></svg>
        </button>
        <button
          v-else
          type="submit"
          class="chat-send-btn"
          :disabled="!draftValue && !attachments.length"
          aria-label="发送消息"
          title="发送"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12 20 4l-5 16-3.5-6.5L4 12Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" /><path d="m11.5 13.5 8-9" stroke="currentColor" stroke-width="1.5" /></svg>
        </button>
      </div>
    </div>

    <p v-if="voiceError" class="chat-voice-error" role="status">{{ voiceError }}</p>
    <p class="chat-hint">Enter 发送 · Shift+Enter 换行 · Ctrl/⌘ + K 开关</p>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useChat } from '../composables/useChat.js'
import { fileToAttachment } from '../utils/image.js'

const { draft, setDraft, send, stop, isLoading, options } = useChat()

const draftValue = computed({
  get: () => draft.value,
  set: (value) => setDraft(value)
})

const textarea = ref(null)
const fileInput = ref(null)
const attachments = ref([])
const listening = ref(false)
const voiceError = ref('')
let recognition = null

function autoGrow(event) {
  const el = event.target
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 150)}px`
}

async function onFile(event) {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    attachments.value.push(await fileToAttachment(file))
  } catch (error) {
    voiceError.value = error.message || '图片处理失败'
    setTimeout(() => { voiceError.value = '' }, 3000)
  } finally {
    event.target.value = ''
  }
}

function removeAttachment(index) {
  attachments.value.splice(index, 1)
}

function toggleVoice() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    voiceError.value = '当前浏览器不支持语音输入'
    return
  }
  if (listening.value) {
    // 乐观复位：部分浏览器的 stop() 不触发 onend 或在未启动时抛错，
    // 不能把状态恢复完全寄托在 onend 回调上。
    try {
      recognition?.stop()
    } catch {
      // 未启动时 stop() 抛 InvalidStateError，忽略即可
    }
    recognition = null
    listening.value = false
    return
  }

  recognition = new SpeechRecognition()
  recognition.lang = document.documentElement.lang || 'zh-CN'
  recognition.interimResults = false
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || ''
    if (transcript) setDraft(`${draft.value ? `${draft.value} ` : ''}${transcript}`)
  }
  recognition.onerror = () => {
    voiceError.value = '语音识别失败，请检查麦克风权限'
    listening.value = false
    recognition = null
  }
  recognition.onend = () => {
    listening.value = false
    recognition = null
  }
  listening.value = true
  try {
    recognition.start()
  } catch {
    listening.value = false
    recognition = null
    voiceError.value = '无法启动语音识别，请检查麦克风权限'
    setTimeout(() => { voiceError.value = '' }, 3000)
  }
}

function submit() {
  const text = draft.value
  const files = attachments.value.slice()
  if (!text && !files.length) return
  attachments.value = []
  if (textarea.value) textarea.value.style.height = 'auto'
  send(text, files)
}
</script>
