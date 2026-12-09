import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const toasts = ref([])
  const confirmState = ref({
    open: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    danger: false,
    resolve: null
  })

  let nextId = 1

  function toast(message, type = 'info', duration = 5000) {
    const id = nextId++
    toasts.value.push({ id, message, type })
    if (duration > 0) {
      setTimeout(() => dismissToast(id), duration)
    }
    return id
  }

  function dismissToast(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }

  function confirm({ title = 'Are you sure?', message = '', confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) {
    return new Promise((resolve) => {
      confirmState.value = {
        open: true,
        title,
        message,
        confirmText,
        cancelText,
        danger,
        resolve
      }
    })
  }

  function resolveConfirm(result) {
    const fn = confirmState.value.resolve
    confirmState.value.open = false
    confirmState.value.resolve = null
    fn?.(result)
  }

  return {
    toasts,
    confirmState,
    toast,
    dismissToast,
    confirm,
    resolveConfirm
  }
})
