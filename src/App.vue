<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppShell from '@/components/layout/AppShell.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { useIdleLogout } from '@/composables/useIdleLogout'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

useIdleLogout({
  isAuthenticated: computed(() => auth.isAuthenticated),
  onWarn: () => ui.toast('You will be signed out in 2 minutes due to inactivity.', 'info', 8000),
  onLogout: async () => {
    await auth.logout()
    ui.toast('Signed out due to 30 minutes of inactivity.', 'info')
    router.push('/login')
  }
})
</script>

<template>
  <AppShell>
    <LoadingState v-if="!auth.ready" label="Starting UniStikom..." />
    <RouterView v-else />
  </AppShell>
  <ToastHost />
  <ConfirmDialog />
</template>
