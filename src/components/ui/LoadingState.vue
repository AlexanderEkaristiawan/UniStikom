<script setup>
defineProps({
  label: { type: String, default: 'Loading...' }
})
</script>

<template>
  <div class="card loading-state" role="status" aria-live="polite">
    <span class="spinner" aria-hidden="true"></span>
    <span class="muted">{{ label }}</span>
  </div>
</template>

<style scoped>
.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-4);
}
</style>
