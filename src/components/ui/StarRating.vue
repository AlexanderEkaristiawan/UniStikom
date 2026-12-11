<script setup>
defineProps({
  modelValue: { type: Number, default: 0 },
  readonly: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="stars" :role="readonly ? 'img' : 'radiogroup'" :aria-label="`Rating ${modelValue} out of 5`">
    <button
      v-for="n in 5"
      :key="n"
      type="button"
      class="star-btn"
      :class="{ filled: n <= modelValue, readonly }"
      :disabled="readonly"
      :aria-label="`${n} star${n > 1 ? 's' : ''}`"
      @click="!readonly && emit('update:modelValue', n)"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" :fill="n <= modelValue ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.stars {
  display: inline-flex;
  gap: 0.25rem;
}
.star-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  min-height: 36px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-border);
  cursor: pointer;
}
.star-btn.filled {
  color: #eab308;
}
.star-btn.readonly {
  min-width: 24px;
  min-height: 24px;
  cursor: default;
}
</style>
