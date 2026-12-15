<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { useIdleLogout } from '@/composables/useIdleLogout'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { APP_NAME } from '@/utils/constants'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()
const { themeLabel, cycleTheme } = useTheme()

useIdleLogout({
  isAuthenticated: computed(() => auth.isAuthenticated),
  onWarn: () => ui.toast('You will be signed out in 2 minutes due to inactivity.', 'info', 8000),
  onLogout: async () => {
    await auth.logout()
    ui.toast('Signed out due to 30 minutes of inactivity.', 'info')
    router.push('/login')
  }
})

async function handleLogout() {
  await auth.logout()
  router.push('/login')
}
</script>

<template>
  <div class="app-shell">
    <header class="topbar">
      <div class="container topbar-inner">
        <RouterLink :to="auth.isAuthenticated ? '/requests' : '/login'" class="brand">{{ APP_NAME }}</RouterLink>
        <nav v-if="auth.isAuthenticated" aria-label="Main navigation" class="desktop-nav">
          <RouterLink to="/requests" active-class="active">Requests</RouterLink>
          <RouterLink to="/requests/new" active-class="active">New Request</RouterLink>
          <RouterLink to="/profile" active-class="active">My Profile</RouterLink>
          <RouterLink to="/volunteer" active-class="active">Volunteer</RouterLink>
        </nav>
        <div class="row" style="gap: var(--space-3);">
          <button type="button" class="btn btn-ghost" @click="cycleTheme">{{ themeLabel }}</button>
          <template v-if="auth.isAuthenticated">
            <span class="muted">{{ auth.profile?.fullName || auth.user?.email }}</span>
            <button type="button" class="btn btn-secondary" @click="handleLogout">Log out</button>
          </template>
          <template v-else>
            <RouterLink to="/login" class="btn btn-ghost">Log in</RouterLink>
            <RouterLink to="/register" class="btn btn-primary">Create account</RouterLink>
          </template>
        </div>
      </div>
    </header>
    <main id="main-content" class="app-main">
      <div class="container">
        <LoadingState v-if="!auth.ready" label="Starting UniStikom..." />
        <RouterView v-else />
      </div>
    </main>
  </div>
  <ToastHost />
  <ConfirmDialog />
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.app-main {
  flex: 1;
  padding: var(--space-6) 0 var(--space-8);
}
</style>
