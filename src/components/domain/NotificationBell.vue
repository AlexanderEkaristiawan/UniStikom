<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useNotificationsStore } from '@/stores/notifications'

const store = useNotificationsStore()
const router = useRouter()
const open = ref(false)
const root = ref(null)

const badgeText = computed(() => (store.unreadCount > 9 ? '9+' : String(store.unreadCount)))
const latest = computed(() => store.items.slice(0, 5))

function onDocClick(e) {
  if (root.value && !root.value.contains(e.target)) {
    open.value = false
  }
}

async function handleSelect(item) {
  open.value = false
  await store.markRead(item.id)
  if (item.link) router.push(item.link)
}

onMounted(() => document.addEventListener('click', onDocClick))
onUnmounted(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" class="bell-wrap">
    <button
      type="button"
      class="btn btn-ghost bell-btn"
      :aria-expanded="open ? 'true' : 'false'"
      aria-label="Notifications"
      @click="open = !open"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      <span v-if="store.unreadCount > 0" class="bell-badge">{{ badgeText }}</span>
    </button>

    <div v-if="open" class="card bell-dropdown">
      <div class="row-between" style="margin-bottom: var(--space-2);">
        <strong>Notifications</strong>
        <RouterLink to="/notifications" @click="open = false">View all</RouterLink>
      </div>
      <div v-if="latest.length === 0" class="muted" style="font-size: var(--fs-sm); padding: var(--space-2) 0;">
        No notifications yet.
      </div>
      <ul v-else class="bell-list">
        <li v-for="n in latest" :key="n.id">
          <button
            type="button"
            class="bell-item"
            :class="{ unread: !n.read }"
            @click="handleSelect(n)"
          >
            <div class="bell-title">{{ n.title }}</div>
            <div class="bell-body">{{ n.body }}</div>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.bell-wrap {
  position: relative;
}
.bell-btn {
  position: relative;
  padding: 0 0.6rem;
}
.bell-badge {
  position: absolute;
  top: 4px;
  right: 2px;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--color-danger);
  color: #ffffff;
  font-size: 11px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bell-dropdown {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: min(90vw, 340px);
  padding: var(--space-3);
  z-index: 80;
  box-shadow: var(--shadow-md);
}
.bell-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}
.bell-item {
  width: 100%;
  text-align: left;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-text);
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.bell-item:hover {
  background: var(--color-surface-alt);
}
.bell-item.unread {
  background: var(--color-primary-soft);
}
.bell-title {
  font-size: var(--fs-sm);
  font-weight: 600;
}
.bell-body {
  font-size: var(--fs-xs);
  color: var(--color-text-muted);
}
</style>
