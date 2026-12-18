<script setup>
defineProps({
  slots: { type: Array, default: () => [] },
  modelValue: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <div class="field">
    <label>Available start times (WITA)</label>
    <div v-if="loading" class="muted" style="font-size: var(--fs-sm);">Checking available slots...</div>
    <div v-else-if="slots.length === 0" class="banner banner-warning">
      No free slots on this day. Try picking another date or duration.
    </div>
    <div v-else class="slot-grid">
      <button
        v-for="t in slots"
        :key="t"
        type="button"
        class="chip"
        :class="{ active: modelValue === t }"
        @click="emit('update:modelValue', t)"
      >
        {{ t }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.slot-grid {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>
