<script setup>
import { computed, onMounted, ref } from 'vue'
import { collection, getCountFromServer, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import AdminNav from '@/components/layout/AdminNav.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { db } from '@/services/firebase'
import { formatTimestamp } from '@/utils/dates'

const loading = ref(true)
const error = ref('')
const stats = ref({
  users: 0,
  activeVolunteers: 0,
  sessionsScheduled: 0,
  sessionsCompleted: 0,
  avgRating: null,
  ratingSampleCount: 0,
  requestsByStatus: {}
})
const recentRequests = ref([])

const maxStatusCount = computed(() => {
  const counts = Object.values(stats.value.requestsByStatus || {})
  return Math.max(1, ...counts)
})

const statusColors = {
  pending: '#f59e0b',
  accepted: '#3b82f6',
  scheduled: '#8b5cf6',
  completed: '#10b981',
  rejected: '#ef4444',
  cancelled: '#6b7280'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const reqStatuses = ['pending', 'accepted', 'scheduled', 'completed', 'rejected', 'cancelled']
    const [
      usersSnap,
      volSnap,
      sessSchedSnap,
      sessCompSnap,
      fbSnap,
      recentSnap,
      ...reqCounts
    ] = await Promise.all([
      getCountFromServer(collection(db, 'users')),
      getCountFromServer(query(collection(db, 'volunteers'), where('isActive', '==', true))),
      getCountFromServer(query(collection(db, 'sessions'), where('status', '==', 'scheduled'))),
      getCountFromServer(query(collection(db, 'sessions'), where('status', '==', 'completed'))),
      getDocs(query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(100))),
      getDocs(query(collection(db, 'supportRequests'), orderBy('createdAt', 'desc'), limit(10))),
      ...reqStatuses.map((st) =>
        getCountFromServer(query(collection(db, 'supportRequests'), where('status', '==', st)))
      )
    ])

    const byStatus = {}
    reqStatuses.forEach((st, i) => {
      byStatus[st] = reqCounts[i].data().count
    })

    const ratings = fbSnap.docs.map((d) => d.data().rating).filter((n) => typeof n === 'number')
    const avg = ratings.length
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : null

    stats.value = {
      users: usersSnap.data().count,
      activeVolunteers: volSnap.data().count,
      sessionsScheduled: sessSchedSnap.data().count,
      sessionsCompleted: sessCompSnap.data().count,
      avgRating: avg,
      ratingSampleCount: ratings.length,
      requestsByStatus: byStatus
    }
    recentRequests.value = recentSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    error.value = err.message || 'Failed to load admin overview.'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="stack">
    <h1>Admin overview</h1>
    <AdminNav />

    <LoadingState v-if="loading" label="Loading platform stats..." />
    <ErrorState v-else-if="error" :message="error" @retry="load" />

    <template v-else>
      <div class="grid-3">
        <div class="card">
          <div class="muted" style="font-size: var(--fs-xs);">Total users</div>
          <strong style="font-size: var(--fs-2xl);">{{ stats.users }}</strong>
        </div>
        <div class="card">
          <div class="muted" style="font-size: var(--fs-xs);">Active volunteers</div>
          <strong style="font-size: var(--fs-2xl);">{{ stats.activeVolunteers }}</strong>
        </div>
        <div class="card">
          <div class="muted" style="font-size: var(--fs-xs);">Sessions scheduled / completed</div>
          <strong style="font-size: var(--fs-2xl);">
            {{ stats.sessionsScheduled }} / {{ stats.sessionsCompleted }}
          </strong>
        </div>
        <div class="card">
          <div class="muted" style="font-size: var(--fs-xs);">
            Average rating (latest {{ stats.ratingSampleCount }})
          </div>
          <strong style="font-size: var(--fs-2xl);">
            {{ stats.avgRating !== null ? `${stats.avgRating} / 5` : '—' }}
          </strong>
        </div>
      </div>

      <div class="card stack-sm">
        <h2>Requests by status</h2>
        <div class="stack-sm">
          <div
            v-for="(count, st) in stats.requestsByStatus"
            :key="st"
            style="display: grid; grid-template-columns: 110px 1fr 40px; align-items: center; gap: var(--space-3);"
          >
            <StatusBadge :status="st" />
            <div style="background: var(--bg-subtle, rgba(128,128,128,0.15)); border-radius: 6px; height: 14px; overflow: hidden;">
              <div
                :style="{
                  width: `${Math.round((count / maxStatusCount) * 100)}%`,
                  backgroundColor: statusColors[st] || 'var(--accent)',
                  height: '100%',
                  borderRadius: '6px',
                  transition: 'width 0.3s ease'
                }"
              />
            </div>
            <strong style="text-align: right;">{{ count }}</strong>
          </div>
        </div>
      </div>

      <div class="card stack-sm">
        <h2>Recent activity (latest 10 requests)</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Student</th>
                <th>Volunteer</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in recentRequests" :key="r.id">
                <td><RouterLink :to="`/requests/${r.id}`">{{ r.title }}</RouterLink></td>
                <td>{{ r.studentName }}</td>
                <td>{{ r.volunteerName }}</td>
                <td><StatusBadge :status="r.status" /></td>
                <td>{{ formatTimestamp(r.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>
