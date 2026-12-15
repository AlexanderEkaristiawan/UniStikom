<script setup>
import { useAuthStore } from '@/stores/auth'
import BottomNav from './BottomNav.vue'
import SiteFooter from './SiteFooter.vue'
import TopBar from './TopBar.vue'

const auth = useAuthStore()
</script>

<template>
  <div class="app-shell">
    <TopBar />
    <main id="main-content" class="app-main" :class="{ 'has-bottom-nav': auth.isAuthenticated }">
      <div class="container">
        <slot />
      </div>
    </main>
    <SiteFooter />
    <BottomNav v-if="auth.isAuthenticated" />
  </div>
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
.app-main.has-bottom-nav {
  padding-bottom: 5rem;
}
@media (min-width: 768px) {
  .app-main.has-bottom-nav {
    padding-bottom: var(--space-8);
  }
}
</style>
