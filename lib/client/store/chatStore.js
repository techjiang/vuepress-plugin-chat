import { computed, reactive } from 'vue'
import { MESSAGE_STATUS, ROLE } from '../../shared/constants.js'

const state = reactive({
  open: false,
  loading: false,
  messages: [],
  error: null,
  controller: null,
  draft: ''
})

let sequence = 0

export function createMessage(role, content = '', extra = {}) {
  sequence += 1
  return {
    id: `${Date.now().toString(36)}-${sequence}`,
    role,
    content,
    createdAt: Date.now(),
    status: MESSAGE_STATUS.DONE,
    ...extra
  }
}

export function setOpen(open) {
  state.open = Boolean(open)
}

export function setLoading(loading) {
  state.loading = Boolean(loading)
}

export function setDraft(draft) {
  state.draft = String(draft ?? '')
}

export function setError(error) {
  state.error = error ? String(error.message || error) : null
}

export function addMessage(message) {
  state.messages.push(message)
  return message
}

export function updateMessage(id, patch) {
  const target = state.messages.find((item) => item.id === id)
  if (target) Object.assign(target, patch)
  return target
}

export function removeMessage(id) {
  const index = state.messages.findIndex((item) => item.id === id)
  if (index >= 0) state.messages.splice(index, 1)
}

export function setController(controller) {
  state.controller = controller
}

export function resetMessages() {
  if (state.controller) state.controller.abort()
  state.controller = null
  state.messages.splice(0)
  state.error = null
  state.loading = false
}

export const chatState = state
export const chatGetters = {
  isOpen: computed(() => state.open),
  isLoading: computed(() => state.loading),
  messages: computed(() => state.messages),
  error: computed(() => state.error),
  draft: computed(() => state.draft),
  lastUserMessage: computed(() => {
    for (let i = state.messages.length - 1; i >= 0; i -= 1) {
      if (state.messages[i].role === ROLE.USER) return state.messages[i]
    }
    return null
  })
}
