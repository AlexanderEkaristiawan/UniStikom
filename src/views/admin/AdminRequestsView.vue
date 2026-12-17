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
import { formatDate, formatTimestamp } from '@/utils/dates'

const statusFilter = ref('all')
const items = ref([])
const loading = ref(true)
const error = ref('')
const limitCount = ref(PAGE_SIZE)

const statuses = ['all', 'pending', 'accepted', 'scheduled', 'completed', 'rejected', 'cancelled']

async function load() {
  loading.value = true
  error.value = ''
  try {
    const col = collection(db, 'supportRequests')
    const q = statusFilter.value === 'all'
      ? query(col, orderBy('createdAt', 'desc'), limit(limitCount.value))
      : query(col, where('status', '==', statusFilter.value), orderBy('createdAt', 'desc'), limit(limitCount.value))
    const snap = await getDocs(q)
    items.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    error.value = err.message || 'Failed to load requests.'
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
    <h1>All requests</h1>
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

    <LoadingState v-if="loading" label="Loading requests..." />
    <ErrorState v-else-if="error" :message="error" @retry="load" />

    <div v-else class="card stack-sm">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Student</th>
              <th>Volunteer</th>
              <th>Preferred date</th>
              <th>Status</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in items" :key="r.id">
              <td><RouterLink :to="`/requests/${r.id}`">{{ r.title }}</RouterLink></td>
              <td>{{ r.categoryName }}</td>
              <td>{{ r.studentName }}</td>
              <td>{{ r.volunteerName }}</td>
              <td>{{ formatDate(r.preferredDate) }} {{ r.preferredStart }} WITA</td>
              <td><StatusBadge :status="r.status" /></td>
              <td>{{ formatTimestamp(r.createdAt) }}</td>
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
