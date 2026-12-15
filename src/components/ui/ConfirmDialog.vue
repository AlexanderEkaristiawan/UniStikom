<script setup>
import { nextTick, onUnmounted, ref, watch } from 'vue'
import { useUiStore } from '@/stores/ui'
import BaseButton from './BaseButton.vue'

const ui = useUiStore()
const dialogRef = ref(null)
let prevFocused = null

function onKeydown(e) {
  if (e.key === 'Escape' && ui.confirmState.open) {
    ui.resolveConfirm(false)
  }
}

watch(
  () => ui.confirmState.open,
  async (open) => {
    if (open) {
      prevFocused = document.activeElement
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      dialogRef.value?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
      prevFocused?.focus?.()
    }
  }
)

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="ui.confirmState.open" class="dialog-backdrop" @click.self="ui.resolveConfirm(false)">
      <div
        ref="dialogRef"
        class="card dialog-box"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        :aria-label="ui.confirmState.title"
      >
        <h3>{{ ui.confirmState.title }}</h3>
        <p v-if="ui.confirmState.message" class="muted">{{ ui.confirmState.message }}</p>
        <div class="dialog-actions">
          <BaseButton variant="secondary" @click="ui.resolveConfirm(false)">
            {{ ui.confirmState.cancelText }}
          </BaseButton>
          <BaseButton
            :variant="ui.confirmState.danger ? 'danger' : 'primary'"
            @click="ui.resolveConfirm(true)"
          >
            {{ ui.confirmState.confirmText }}
          </BaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  background: rgb(15 23 42 / 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  z-index: 100;
}
.dialog-box {
  width: 100%;
  max-width: 420px;
}
.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-4);
}
</style>
