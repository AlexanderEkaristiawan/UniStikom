<script setup>
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { formatDate } from '@/utils/dates'

defineProps({
  session: { type: Object, required: true },
  myUid: { type: String, default: '' }
})
</script>

<template>
  <RouterLink :to="`/sessions/${session.id}`" class="card sess-card">
    <div class="row-between">
      <span class="muted" style="font-size: var(--fs-xs);">{{ session.categoryName }}</span>
      <StatusBadge :status="session.status" />
    </div>
    <div class="row-between" style="margin: var(--space-2) 0;">
      <strong>{{ formatDate(session.date) }} &middot; {{ session.startTime }}–{{ session.endTime }} WITA</strong>
      <span class="badge badge-muted">{{ session.durationMin }} min</span>
    </div>
    <div class="row-between muted" style="font-size: var(--fs-sm);">
      <span>
        {{ session.studentId === myUid ? `Volunteer: ${session.volunteerName}` : `Student: ${session.studentName}` }}
      </span>
      <span>{{ session.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }}</span>
    </div>
  </RouterLink>
</template>

<style scoped>
.sess-card {
  display: block;
  color: inherit;
  text-decoration: none;
}
.sess-card:hover {
  border-color: var(--color-primary);
  text-decoration: none;
}
</style>
