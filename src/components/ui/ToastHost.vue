<script setup>
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
</script>

<template>
  <div class="toast-host" aria-live="polite" aria-atomic="true">
    <div
      v-for="t in ui.toasts"
      :key="t.id"
      class="toast"
      :class="`toast-${t.type}`"
      role="status"
    >
      <span>{{ t.message }}</span>
      <button
        type="button"
        class="toast-close"
        aria-label="Dismiss notification"
        @click="ui.dismissToast(t.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  bottom: 4.5rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: min(92vw, 380px);
  z-index: 120;
  pointer-events: none;
}

@media (min-width: 640px) {
  .toast-host {
    top: 1rem;
    right: 1rem;
    bottom: auto;
    left: auto;
    transform: none;
  }
}

.toast {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
  font-size: var(--fs-sm);
}

.toast-success {
  border-left: 4px solid var(--color-success);
}
.toast-error {
  border-left: 4px solid var(--color-danger);
}
.toast-info {
  border-left: 4px solid var(--color-info);
}

.toast-close {
  border: none;
  background: transparent;
  color: var(--color-text-muted);
  font-size: 1.15rem;
  cursor: pointer;
  min-width: 28px;
  min-height: 28px;
}
</style>
