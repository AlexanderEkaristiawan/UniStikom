<script setup>
import { computed, onMounted, ref } from 'vue'
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore'
import AdminNav from '@/components/layout/AdminNav.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { callFunction } from '@/services/api'
import { db } from '@/services/firebase'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { PAGE_SIZE } from '@/utils/constants'
import { formatTimestamp } from '@/utils/dates'

const auth = useAuthStore()
const ui = useUiStore()

const users = ref([])
const loading = ref(true)
const error = ref('')
const search = ref('')
const limitCount = ref(PAGE_SIZE)
const busyUid = ref('')

async function load() {
  loading.value = true
  error.value = ''
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(limitCount.value))
    const snap = await getDocs(q)
    users.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    error.value = err.message || 'Failed to load users.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const filtered = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return users.value
  return users.value.filter(
    (u) =>
      (u.studentId || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.fullName || '').toLowerCase().includes(q)
  )
})

async function toggleStatus(u) {
  const nextStatus = u.status === 'active' ? 'disabled' : 'active'
  const ok = await ui.confirm({
    title: `${nextStatus === 'disabled' ? 'Deactivate' : 'Reactivate'} ${u.fullName}?`,
    message:
      nextStatus === 'disabled'
        ? 'The user will be blocked from signing in and their volunteer profile will be paused.'
        : 'The user will be able to sign in again.',
    confirmText: nextStatus === 'disabled' ? 'Deactivate' : 'Reactivate',
    danger: nextStatus === 'disabled'
  })
  if (!ok) return

  busyUid.value = u.uid
  try {
    await callFunction('admin-user-status', { uid: u.uid, status: nextStatus }, { authenticated: true })
    u.status = nextStatus
    ui.toast(`User ${nextStatus === 'disabled' ? 'deactivated' : 'reactivated'}.`, 'success')
  } catch (err) {
    ui.toast(err.userMessage || 'Action failed.', 'error')
  } finally {
    busyUid.value = ''
  }
}

function loadMore() {
  limitCount.value += PAGE_SIZE
  load()
}
</script>

<template>
  <div class="stack">
    <h1>Users</h1>
    <AdminNav />

    <div class="card">
      <BaseInput
        v-model="search"
        label="Search loaded users"
        placeholder="Filter by Student ID, email, or name..."
      />
    </div>

    <LoadingState v-if="loading" label="Loading users..." />
    <ErrorState v-else-if="error" :message="error" @retry="load" />

    <div v-else class="card stack-sm">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Student ID</th>
              <th>Email</th>
              <th>Role</th>
              <th>Volunteer</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Last login</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in filtered" :key="u.uid">
              <td>{{ u.fullName }}</td>
              <td>{{ u.studentId }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.role }}</td>
              <td>{{ u.isVolunteer ? 'Yes' : 'No' }}</td>
              <td><StatusBadge :status="u.status" /></td>
              <td>{{ formatTimestamp(u.createdAt) }}</td>
              <td>{{ formatTimestamp(u.lastLoginAt) }}</td>
              <td>
                <BaseButton
                  v-if="u.uid !== auth.firebaseUser?.uid && u.role !== 'admin'"
                  :variant="u.status === 'active' ? 'danger' : 'secondary'"
                  size="sm"
                  :loading="busyUid === u.uid"
                  @click="toggleStatus(u)"
                >
                  {{ u.status === 'active' ? 'Deactivate' : 'Reactivate' }}
                </BaseButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="users.length >= limitCount" style="text-align: center;">
        <BaseButton variant="secondary" @click="loadMore">Load more</BaseButton>
      </div>
    </div>
  </div>
</template>
