<script setup>
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { formatDate, formatTimestamp } from '@/utils/dates'

defineProps({
  request: { type: Object, required: true },
  role: { type: String, default: 'student' }
})
</script>

<template>
  <RouterLink :to="`/requests/${request.id}`" class="card req-card">
    <div class="row-between">
      <span class="muted" style="font-size: var(--fs-xs);">{{ request.categoryName }}</span>
      <StatusBadge :status="request.status" />
    </div>
    <h3 style="margin: var(--space-1) 0;">{{ request.title }}</h3>
    <div class="row-between muted" style="font-size: var(--fs-sm);">
      <span>
        {{ role === 'volunteer' ? `From ${request.studentName}` : `To ${request.volunteerName}` }}
      </span>
      <span>
        {{ formatDate(request.preferredDate) }} &middot; {{ request.preferredStart }} WITA ({{ request.durationMin }}m)
      </span>
    </div>
    <div class="muted" style="font-size: var(--fs-xs); margin-top: var(--space-1);">
      {{ request.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }} &middot; Submitted {{ formatTimestamp(request.createdAt) }}
    </div>
  </RouterLink>
</template>

<style scoped>
.req-card {
  display: block;
  color: inherit;
  text-decoration: none;
}
.req-card:hover {
  border-color: var(--color-primary);
  text-decoration: none;
}
</style>
