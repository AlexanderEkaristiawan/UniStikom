<script setup>
import { useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import { useNotificationsStore } from '@/stores/notifications'
import { formatTimestamp } from '@/utils/dates'

const store = useNotificationsStore()
const router = useRouter()

async function openItem(n) {
  await store.markRead(n.id)
  if (n.link) router.push(n.link)
}
</script>

<template>
  <div class="stack" style="max-width: 760px;">
    <div class="row-between">
      <h1>Notifications</h1>
      <BaseButton
        v-if="store.unreadCount > 0"
        variant="secondary"
        size="sm"
        @click="store.markAllRead()"
      >
        Mark all as read
      </BaseButton>
    </div>

    <LoadingState v-if="store.loading" label="Loading notifications..." />
    <EmptyState
      v-else-if="store.items.length === 0"
      title="No notifications"
      description="Updates about your requests and sessions will appear here."
    />

    <div v-else class="stack-sm">
      <button
        v-for="n in store.items"
        :key="n.id"
        type="button"
        class="card notif-item"
        :class="{ unread: !n.read }"
        @click="openItem(n)"
      >
        <div class="row-between">
          <strong>{{ n.title }}</strong>
          <span v-if="!n.read" class="badge badge-info">Unread</span>
        </div>
        <p style="margin: var(--space-1) 0; text-align: left;">{{ n.body }}</p>
        <div class="muted" style="font-size: var(--fs-xs); text-align: left;">
          {{ formatTimestamp(n.createdAt) }}
        </div>
      </button>

      <div v-if="store.hasMore" style="text-align: center;">
        <BaseButton variant="secondary" @click="store.loadMore()">Load more</BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.notif-item {
  width: 100%;
  text-align: left;
  cursor: pointer;
  color: var(--color-text);
}
.notif-item.unread {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}
</style>
