<script setup>
import { computed, onMounted, ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useRequestsStore } from '@/stores/requests'
import { useSessionsStore } from '@/stores/sessions'
import { useVolunteersStore } from '@/stores/volunteers'
import { formatDate } from '@/utils/dates'

const auth = useAuthStore()
const sessions = useSessionsStore()
const requests = useRequestsStore()
const volunteers = useVolunteersStore()

const roleFilter = ref('all')
const statusFilter = ref('all')
const categoryFilter = ref('all')
const fromDate = ref('')
const toDate = ref('')

onMounted(() => {
  volunteers.loadCategories(true)
})

const uid = computed(() => auth.firebaseUser?.uid || '')

const completedAsStudent = computed(
  () => sessions.asStudent.filter((s) => s.status === 'completed').length
)
const completedAsVolunteer = computed(
  () => sessions.asVolunteer.filter((s) => s.status === 'completed').length
)

const timeline = computed(() => {
  const items = []

  for (const s of sessions.allSessions) {
    if (!['completed', 'cancelled'].includes(s.status)) continue
    const role = s.studentId === uid.value ? 'student' : 'volunteer'
    items.push({
      key: `sess-${s.id}`,
      kind: 'session',
      id: s.id,
      link: `/sessions/${s.id}`,
      date: s.date,
      title: `${s.categoryName} session`,
      counterpart: role === 'student' ? s.volunteerName : s.studentName,
      categoryName: s.categoryName,
      status: s.status,
      role,
      hasFeedback: s.hasFeedback
    })
  }

  const allReqs = [...requests.asStudent, ...requests.asVolunteer]
  const seenReq = new Set()
  for (const r of allReqs) {
    if (seenReq.has(r.id)) continue
    seenReq.add(r.id)
    if (!['rejected', 'cancelled'].includes(r.status) || r.sessionId) continue
    const role = r.studentId === uid.value ? 'student' : 'volunteer'
    items.push({
      key: `req-${r.id}`,
      kind: 'request',
      id: r.id,
      link: `/requests/${r.id}`,
      date: r.preferredDate,
      title: r.title,
      counterpart: role === 'student' ? r.volunteerName : r.studentName,
      categoryName: r.categoryName,
      status: r.status,
      role
    })
  }

  return items
    .filter((i) => {
      if (roleFilter.value !== 'all' && i.role !== roleFilter.value) return false
      if (statusFilter.value !== 'all' && i.status !== statusFilter.value) return false
      if (categoryFilter.value !== 'all' && i.categoryName !== categoryFilter.value) return false
      if (fromDate.value && i.date < fromDate.value) return false
      if (toDate.value && i.date > toDate.value) return false
      return true
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
})
</script>

<template>
  <div class="stack">
    <h1>Support history</h1>

    <div class="grid-3">
      <div class="card">
        <div class="muted" style="font-size: var(--fs-xs);">Completed as student</div>
        <strong style="font-size: var(--fs-xl);">{{ completedAsStudent }}</strong>
      </div>
      <div class="card">
        <div class="muted" style="font-size: var(--fs-xs);">Completed as volunteer</div>
        <strong style="font-size: var(--fs-xl);">{{ completedAsVolunteer }}</strong>
      </div>
      <div class="card">
        <div class="muted" style="font-size: var(--fs-xs);">Volunteer rating</div>
        <strong style="font-size: var(--fs-xl);">
          {{ auth.volunteerProfile?.ratingCount ? `${auth.volunteerProfile.ratingAvg} / 5` : '—' }}
        </strong>
      </div>
    </div>

    <div class="card grid-3">
      <BaseSelect
        v-model="roleFilter"
        label="Role"
        :options="[
          { value: 'all', label: 'All roles' },
          { value: 'student', label: 'As student' },
          { value: 'volunteer', label: 'As volunteer' }
        ]"
      />
      <BaseSelect
        v-model="statusFilter"
        label="Status"
        :options="[
          { value: 'all', label: 'All statuses' },
          { value: 'completed', label: 'Completed' },
          { value: 'cancelled', label: 'Cancelled' },
          { value: 'rejected', label: 'Declined' }
        ]"
      />
      <BaseSelect
        v-model="categoryFilter"
        label="Category"
        :options="[
          { value: 'all', label: 'All categories' },
          ...volunteers.categories.map((c) => ({ value: c.name, label: c.name }))
        ]"
      />
      <BaseInput v-model="fromDate" label="From date" type="date" />
      <BaseInput v-model="toDate" label="To date" type="date" />
    </div>

    <EmptyState
      v-if="timeline.length === 0"
      title="No history items match these filters"
      description="Completed, cancelled, and declined items will appear here."
    />

    <div v-else class="stack-sm">
      <RouterLink v-for="item in timeline" :key="item.key" :to="item.link" class="card hist-card">
        <div class="row-between">
          <span class="muted" style="font-size: var(--fs-xs);">{{ item.categoryName }} &middot; {{ item.role }}</span>
          <StatusBadge :status="item.status" />
        </div>
        <div class="row-between" style="margin-top: var(--space-1);">
          <strong>{{ item.title }}</strong>
          <span class="muted" style="font-size: var(--fs-sm);">{{ formatDate(item.date) }}</span>
        </div>
        <div class="row-between muted" style="font-size: var(--fs-xs); margin-top: var(--space-1);">
          <span>With {{ item.counterpart }}</span>
          <span v-if="item.status === 'completed'">
            {{ item.hasFeedback ? 'Feedback submitted' : 'No feedback yet' }}
          </span>
        </div>
      </RouterLink>

      <div style="text-align: center;">
        <BaseButton variant="secondary" @click="sessions.loadMore()">Load more sessions</BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hist-card {
  display: block;
  color: inherit;
  text-decoration: none;
}
.hist-card:hover {
  border-color: var(--color-primary);
  text-decoration: none;
}
</style>
