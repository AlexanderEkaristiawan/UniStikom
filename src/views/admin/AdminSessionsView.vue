<script setup>
import { onMounted, ref, watch } from 'vue'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import AdminNav from '@/components/layout/AdminNav.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { db } from '@/services/firebase'
import { PAGE_SIZE } from '@/utils/constants'
import { formatDate } from '@/utils/dates'

const statusFilter = ref('all')
const items = ref([])
const loading = ref(true)
const error = ref('')
const limitCount = ref(PAGE_SIZE)

const statuses = ['all', 'scheduled', 'completed', 'cancelled']

async function load() {
  loading.value = true
  error.value = ''
  try {
    const col = collection(db, 'sessions')
    const q = statusFilter.value === 'all'
      ? query(col, orderBy('date', 'desc'), limit(limitCount.value))
      : query(col, where('status', '==', statusFilter.value), orderBy('date', 'desc'), limit(limitCount.value))
    const snap = await getDocs(q)
    items.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    error.value = err.message || 'Failed to load sessions.'
  } finally {
    loading.value = false
  }
}

watch(statusFilter, () => {
  limitCount.value = PAGE_SIZE
  load()
})

onMounted(load)

function loadMore() {
  limitCount.value += PAGE_SIZE
  load()
}
</script>

<template>
  <div class="stack">
    <h1>All sessions</h1>
    <AdminNav />

    <div class="row" style="gap: var(--space-2);">
      <button
        v-for="st in statuses"
        :key="st"
        type="button"
        class="chip"
        :class="{ active: statusFilter === st }"
        @click="statusFilter = st"
      >
        {{ st === 'all' ? 'All' : st.charAt(0).toUpperCase() + st.slice(1) }}
      </button>
    </div>

    <LoadingState v-if="loading" label="Loading sessions..." />
    <ErrorState v-else-if="error" :message="error" @retry="load" />

    <div v-else class="card stack-sm">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date &amp; time</th>
              <th>Category</th>
              <th>Student</th>
              <th>Volunteer</th>
              <th>Mode</th>
              <th>Status</th>
              <th>Feedback</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="s in items" :key="s.id">
              <td>
                <RouterLink :to="`/sessions/${s.id}`">
                  {{ formatDate(s.date) }} {{ s.startTime }}–{{ s.endTime }} WITA
                </RouterLink>
              </td>
              <td>{{ s.categoryName }}</td>
              <td>{{ s.studentName }}</td>
              <td>{{ s.volunteerName }}</td>
              <td>{{ s.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }}</td>
              <td><StatusBadge :status="s.status" /></td>
              <td>{{ s.hasFeedback ? 'Yes' : 'No' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="items.length >= limitCount" style="text-align: center;">
        <BaseButton variant="secondary" @click="loadMore">Load more</BaseButton>
      </div>
    </div>
  </div>
</template>
