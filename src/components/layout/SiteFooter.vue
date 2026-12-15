<script setup>
import { APP_NAME, SUPPORT_EMAIL } from '@/utils/constants'
</script>

<template>
  <footer class="site-footer">
    <div class="container row-between">
      <span class="muted">{{ APP_NAME }} &middot; Peer Support</span>
      <div class="row">
        <RouterLink to="/code-of-conduct">Code of Conduct</RouterLink>
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.site-footer {
  border-top: 1px solid rgb(255 255 255 / 0.15);
  background: #0b1f3a;
  color: #ffffff;
  padding: var(--space-8) 0;
  font-size: var(--fs-sm);
  margin-top: auto;
}

.site-footer .muted {
  color: rgb(255 255 255 / 0.78);
}

.site-footer a {
  color: #bfdbfe;
}

.site-footer a:hover {
  color: #ffffff;
}
</style>
