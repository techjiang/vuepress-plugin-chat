<template>
  <div
    class="plugin-chat-root"
    :class="[
      `chat-pos-${fab.position || options.position}`,
      options.ui.className,
      { 'chat-dragging': dragging }
    ]"
    :style="themeStyle"
  >
    <Transition name="chat-pop">
      <ChatPanel v-if="isOpen" />
    </Transition>

    <Transition name="chat-pop">
      <button
        v-if="!isOpen"
        type="button"
        class="chat-fab"
        :class="[
          `chat-fab-${fab.shape}`,
          `chat-fab-${fab.variant}`,
          {
            'chat-fab-pulse': fab.pulse,
            'chat-fab-glow': fab.glow,
            'chat-has-badge': !!fab.badge
          },
          fab.className
        ]"
        :style="fabStyle"
        :aria-label="fab.ariaLabel || fab.label"
        :aria-expanded="isOpen"
        @click="toggle"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <template v-if="fab.showIcon">
          <img v-if="fab.iconUrl" class="chat-fab-icon-img" :src="fab.iconUrl" alt="" aria-hidden="true" />
          <span v-else-if="fab.iconText" class="chat-fab-icon-text" aria-hidden="true">{{ fab.iconText }}</span>
          <svg v-else-if="fab.iconPath" viewBox="0 0 24 24" aria-hidden="true" class="chat-fab-icon">
            <path :d="fab.iconPath" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true" class="chat-fab-icon">
            <path
              d="M12 3c5 0 9 3.6 9 8.1 0 4.4-4 8-9 8-1 0-2-.1-2.9-.4L5 21l1.2-3.4C4.2 16.2 3 13.8 3 11.1 3 6.6 7 3 12 3Z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linejoin="round"
            />
            <path d="M8.5 11.2h7M8.5 14h4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
          </svg>
        </template>
        <span v-if="fab.showLabel && fab.label" class="chat-fab-label">{{ fab.label }}</span>
        <span v-if="fab.badge" class="chat-fab-badge" aria-hidden="true">{{ fab.badge }}</span>
      </button>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useChat } from '../composables/useChat.js'
import ChatPanel from './ChatPanel.vue'
import '../styles/chat.css'

const { isOpen, toggle, open, options } = useChat()

const THEME_VAR_MAP = {
  primary: '--chat-brand',
  onPrimary: '--chat-on-brand',
  bg: '--chat-bg',
  bgSoft: '--chat-bg-soft',
  bgAlt: '--chat-bg-alt',
  text: '--chat-text',
  textMuted: '--chat-text-2',
  textFaint: '--chat-text-3',
  border: '--chat-border',
  danger: '--chat-danger',
  success: '--chat-success',
  shadow: '--chat-shadow',
  radius: '--chat-radius',
  fontFamily: '--chat-font',
  fontMono: '--chat-font-mono'
}

const themeStyle = computed(() => {
  const theme = options.ui.theme || {}
  const style = {}
  for (const [key, cssVar] of Object.entries(THEME_VAR_MAP)) {
    if (theme[key]) style[cssVar] = theme[key]
  }
  if (fab.value.margin) style['--chat-pos-margin'] = fab.value.margin
  // 拖拽偏移作用在整个组件容器上，保证面板跟随按钮移动后的位置。
  if (offset.value.x || offset.value.y) {
    style.translate = `${offset.value.x}px ${offset.value.y}px`
  }
  return style
})

const fab = computed(() => options.ui.fab || {})

const FAB_VAR_MAP = {
  width: '--fab-width',
  height: '--fab-height',
  padding: '--fab-padding',
  radius: '--fab-radius',
  fontSize: '--fab-font-size',
  iconSize: '--fab-icon-size',
  background: '--fab-bg',
  color: '--fab-color',
  borderColor: '--fab-border-color',
  shadow: '--fab-shadow',
  hoverBackground: '--fab-hover-bg',
  hoverColor: '--fab-hover-color',
  hoverTransform: '--fab-hover-transform',
  transition: '--fab-transition'
}

const dragging = ref(false)
const offset = ref({
  x: fab.value.offset?.x || 0,
  y: fab.value.offset?.y || 0
})
const dragStart = ref(null)

const fabStyle = computed(() => {
  const style = {}
  for (const [key, cssVar] of Object.entries(FAB_VAR_MAP)) {
    if (fab.value[key]) style[cssVar] = fab.value[key]
  }
  style['--fab-hover-scale'] = String(fab.value.hoverScale ?? 1)
  return style
})

function onPointerDown(event) {
  if (!options.ui.allowDrag || event.button !== 0) return
  dragStart.value = {
    clientX: event.clientX,
    clientY: event.clientY,
    originX: offset.value.x,
    originY: offset.value.y
  }
  dragging.value = true
  event.currentTarget.setPointerCapture?.(event.pointerId)
}

function onPointerMove(event) {
  if (!dragging.value || !dragStart.value) return
  const dx = event.clientX - dragStart.value.clientX
  const dy = event.clientY - dragStart.value.clientY
  if (Math.abs(dx) + Math.abs(dy) < 4) return
  const maxX = Math.max(0, window.innerWidth - 140)
  const maxY = Math.max(0, window.innerHeight - 120)
  const clamp = (value, limit) => Math.min(limit, Math.max(-limit, value))
  offset.value = {
    x: clamp(dragStart.value.originX + dx, maxX),
    y: clamp(dragStart.value.originY + dy, maxY)
  }
}

function onPointerUp() {
  dragging.value = false
  dragStart.value = null
}

function onKeydown(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    toggle()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  if (options.autoOpen) open()
})
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>
