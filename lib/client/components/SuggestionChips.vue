<template>
  <div class="chat-suggestions" role="group" aria-label="推荐问题">
    <button
      v-for="item in items"
      :key="item"
      type="button"
      class="chat-chip"
      @click="emit('select', item)"
    >
      {{ item }}
    </button>
  </div>
</template>

<script setup>
defineProps({
  items: { type: Array, default: () => [] }
})
const emit = defineEmits(['select'])
</script>
