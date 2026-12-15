<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import NotificationBell from '@/components/domain/NotificationBell.vue'
import Avatar from '@/components/ui/Avatar.vue'
import { useTheme } from '@/composables/useTheme'
import { useAuthStore } from '@/stores/auth'
import { APP_NAME } from '@/utils/constants'

const auth = useAuthStore()
const router = useRouter()
const { theme, themeLabel, cycleTheme } = useTheme()

const menuOpen = ref(false)
const menuRef = ref(null)

function onDocClick(e) {
  if (menuRef.value && !menuRef.value.contains(e.target)) {
    menuOpen.value = false
  }
}

async function handleLogout() {
  menuOpen.value = false
  await auth.logout()
  router.push('/login')
}

onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <header class="topbar">
    <div class="container topbar-inner">
      <RouterLink :to="auth.isAuthenticated ? '/dashboard' : '/'" class="brand">
        <span>{{ APP_NAME }}</span>
      </RouterLink>

      <nav v-if="auth.isAuthenticated" aria-label="Main navigation" class="desktop-nav">
        <RouterLink to="/dashboard" active-class="active">Dashboard</RouterLink>
        <RouterLink to="/requests" active-class="active">Requests</RouterLink>
        <RouterLink to="/sessions" active-class="active">Sessions</RouterLink>
        <RouterLink to="/history" active-class="active">History</RouterLink>
        <RouterLink v-if="auth.isAdmin" to="/admin" active-class="active">Admin</RouterLink>
      </nav>

      <div class="row" style="gap: var(--space-2);">
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :title="`Theme: ${themeLabel} (click to switch)`"
          :aria-label="`Theme: ${themeLabel}. Switch theme`"
          @click="cycleTheme"
        >
          <svg v-if="theme === 'light'" class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </svg>
          <svg v-else-if="theme === 'dark'" class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.985 12.486A9 9 0 1 1 11.514 3.015a7 7 0 0 0 9.471 9.471Z" />
          </svg>
          <svg v-else class="theme-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="13" rx="2" />
            <path d="M8 21h8m-4-4v4" />
          </svg>
        </button>

        <template v-if="auth.isAuthenticated">
          <NotificationBell />
          <div ref="menuRef" class="user-menu">
            <button
              type="button"
              class="btn btn-ghost user-trigger"
              :aria-expanded="menuOpen ? 'true' : 'false'"
              aria-label="Account menu"
              @click="menuOpen = !menuOpen"
            >
              <Avatar :name="auth.profile?.fullName || 'U'" :uid="auth.firebaseUser?.uid || ''" :size="30" />
              <span class="user-name">{{ auth.profile?.fullName || 'Account' }}</span>
            </button>

            <div v-if="menuOpen" class="card user-dropdown">
              <RouterLink to="/profile" class="menu-link" @click="menuOpen = false">Profile</RouterLink>
              <RouterLink to="/volunteer" class="menu-link" @click="menuOpen = false">
                {{ auth.isVolunteer ? 'Volunteer profile' : 'Become a volunteer' }}
              </RouterLink>
              <RouterLink v-if="auth.isAdmin" to="/admin" class="menu-link" @click="menuOpen = false">
                Admin panel
              </RouterLink>
              <hr class="divider" style="margin: var(--space-1) 0;" />
              <button type="button" class="menu-link menu-danger" @click="handleLogout">Log out</button>
            </div>
          </div>
        </template>

        <template v-else>
          <RouterLink to="/login" class="btn btn-ghost btn-sm">Log in</RouterLink>
          <RouterLink to="/register" class="btn btn-primary btn-sm">Create account</RouterLink>
        </template>
      </div>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  background: #0b1f3a;
  border-bottom: 1px solid var(--color-border);
  color: #ffffff;
}
.topbar-inner {
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-weight: 800;
  font-size: var(--fs-lg);
  color: #ffffff;
  text-decoration: none;
}
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--color-primary);
  color: #ffffff;
  font-size: 16px;
}
.desktop-nav {
  display: none;
  align-items: center;
  gap: var(--space-2);
}
@media (min-width: 768px) {
  .desktop-nav {
    display: flex;
  }
}
.desktop-nav a {
  position: relative;
  padding: 0.45rem 0.75rem;
  border-radius: var(--radius-sm);
  color: rgb(255 255 255 / 0.78);
  font-size: var(--fs-sm);
  font-weight: 600;
  transition: color 160ms ease, background-color 160ms ease;
}
.desktop-nav a:hover {
  color: #ffffff;
  background: rgb(96 165 250 / 0.12);
  text-decoration: none;
}
.desktop-nav a.active {
  background: rgb(96 165 250 / 0.2);
  color: #ffffff;
  text-decoration: none;
}
.desktop-nav a.active::after {
  content: '';
  position: absolute;
  left: 0.75rem;
  right: 0.75rem;
  bottom: 0.15rem;
  height: 2px;
  border-radius: 2px;
  background: #93c5fd;
}
.topbar .btn-ghost,
.topbar .btn-primary {
  color: #ffffff;
}
.topbar .btn-ghost:hover:not(:disabled),
.topbar .btn-ghost:focus-visible {
  background: rgb(96 165 250 / 0.2);
}
.theme-icon {
  width: 18px;
  height: 18px;
  flex: 0 0 auto;
}
.user-menu {
  position: relative;
}
.user-trigger {
  padding: 0 0.45rem;
}
.user-name {
  display: none;
  max-width: 140px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (min-width: 640px) {
  .user-name {
    display: inline;
  }
}
.user-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: 210px;
  padding: var(--space-2);
  z-index: 80;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
}
.menu-link {
  display: flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-3);
  border: none;
  background: transparent;
  color: var(--color-text);
  font-family: inherit;
  font-size: var(--fs-sm);
  font-weight: 500;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: left;
  text-decoration: none;
}
.menu-link:hover {
  background: var(--color-surface-alt);
  text-decoration: none;
}
.menu-danger {
  color: var(--color-danger);
}
</style>
