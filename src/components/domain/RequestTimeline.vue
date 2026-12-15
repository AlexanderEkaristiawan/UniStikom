<script setup>
import { computed } from 'vue'
import { formatTimestamp } from '@/utils/dates'

const props = defineProps({
  request: { type: Object, required: true }
})

const steps = computed(() => {
  const r = props.request
  const list = [{ label: 'Submitted', time: formatTimestamp(r.createdAt), done: true }]

  if (r.status === 'rejected') {
    list.push({ label: 'Declined', time: formatTimestamp(r.respondedAt || r.updatedAt), done: true, danger: true })
    return list
  }
  if (r.status === 'cancelled') {
    list.push({ label: 'Cancelled', time: formatTimestamp(r.updatedAt), done: true, muted: true })
    return list
  }

  list.push({
    label: 'Accepted',
    time: r.respondedAt ? formatTimestamp(r.respondedAt) : 'Pending',
    done: ['accepted', 'scheduled', 'completed'].includes(r.status)
  })
  list.push({
    label: 'Session scheduled',
    time: ['scheduled', 'completed'].includes(r.status) ? 'Scheduled' : 'Waiting',
    done: ['scheduled', 'completed'].includes(r.status)
  })
  list.push({
    label: 'Completed',
    time: r.completedAt ? formatTimestamp(r.completedAt) : 'Waiting',
    done: r.status === 'completed'
  })
  return list
})
</script>

<template>
  <ol class="timeline">
    <li v-for="s in steps" :key="s.label" class="tl-item" :class="{ done: s.done, danger: s.danger }">
      <span class="tl-dot" aria-hidden="true"></span>
      <div>
        <div class="tl-label">{{ s.label }}</div>
        <div class="muted" style="font-size: var(--fs-xs);">{{ s.time }}</div>
      </div>
    </li>
  </ol>
</template>

<style scoped>
.timeline {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.tl-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  color: var(--color-text-muted);
}
.tl-item.done {
  color: var(--color-text);
}
.tl-dot {
  width: 12px;
  height: 12px;
  margin-top: 5px;
  border-radius: 50%;
  border: 2px solid var(--color-border);
  background: var(--color-surface);
  flex-shrink: 0;
}
.tl-item.done .tl-dot {
  border-color: var(--color-success);
  background: var(--color-success);
}
.tl-item.danger .tl-dot {
  border-color: var(--color-danger);
  background: var(--color-danger);
}
.tl-label {
  font-size: var(--fs-sm);
  font-weight: 600;
}
</style>
