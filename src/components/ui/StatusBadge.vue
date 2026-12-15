<script setup>
import { computed } from 'vue'

const props = defineProps({
  status: { type: String, required: true }
})

const LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  scheduled: 'Scheduled',
  completed: 'Completed',
  rejected: 'Declined',
  cancelled: 'Cancelled',
  active: 'Active',
  disabled: 'Disabled'
}

const badgeClass = computed(() => {
  if (props.status === 'active') return 'badge-completed'
  if (props.status === 'disabled') return 'badge-rejected'
  return `badge-${props.status}`
})
</script>

<template>
  <span class="badge" :class="badgeClass">{{ LABELS[status] || status }}</span>
</template>
