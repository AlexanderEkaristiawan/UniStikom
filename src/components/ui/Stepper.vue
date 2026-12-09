<script setup>
defineProps({
  steps: { type: Array, required: true },
  current: { type: Number, required: true }
})
</script>

<template>
  <nav aria-label="Progress" class="stepper">
    <ol class="stepper-list">
      <li
        v-for="(label, idx) in steps"
        :key="label"
        class="stepper-item"
        :class="{ active: idx + 1 === current, done: idx + 1 < current }"
        :aria-current="idx + 1 === current ? 'step' : undefined"
      >
        <span class="stepper-num">{{ idx + 1 < current ? '✓' : idx + 1 }}</span>
        <span class="stepper-label">{{ label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.stepper-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
  gap: var(--space-2);
  list-style: none;
  padding: 0;
  margin: 0 0 var(--space-4);
}
.stepper-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font-size: var(--fs-xs);
  color: var(--color-text-muted);
}
.stepper-item.active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-weight: 700;
}
.stepper-item.done {
  border-color: var(--color-success);
  color: var(--color-success);
}
.stepper-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--color-surface-alt);
  font-weight: 700;
  flex-shrink: 0;
}
.stepper-item.active .stepper-num {
  background: var(--color-primary);
  color: #fff;
}
</style>
