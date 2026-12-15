<script setup>
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, default: '?' },
  uid: { type: String, default: '' },
  size: { type: Number, default: 40 }
})

const PALETTE = ['#1d4ed8', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#0369a1', '#4338ca']

const initials = computed(() => {
  const parts = String(props.name || '?').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
})

const bg = computed(() => {
  let hash = 0
  const seed = props.uid || props.name || ''
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  return PALETTE[hash % PALETTE.length]
})
</script>

<template>
  <span
    class="avatar"
    :style="{ width: `${size}px`, height: `${size}px`, backgroundColor: bg, fontSize: `${Math.round(size * 0.38)}px` }"
    aria-hidden="true"
  >
    {{ initials }}
  </span>
</template>

<style scoped>
.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #ffffff;
  font-weight: 700;
  flex-shrink: 0;
  user-select: none;
}
</style>
