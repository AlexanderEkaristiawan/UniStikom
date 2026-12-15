<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import RequestCard from '@/components/domain/RequestCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import { useAuthStore } from '@/stores/auth'
import { useRequestsStore } from '@/stores/requests'

const auth = useAuthStore()
const requests = useRequestsStore()
const route = useRoute()
const router = useRouter()

const tab = ref(route.query.tab === 'incoming' && auth.isVolunteer ? 'incoming' : 'mine')
const statusFilter = ref('all')

watch(
  () => route.query.tab,
  (val) => {
    if (val === 'incoming' && auth.isVolunteer) tab.value = 'incoming'
    else if (val === 'mine') tab.value = 'mine'
  }
)

function setTab(next) {
  tab.value = next
  router.replace({ query: { tab: next } })
}

const statuses = ['all', 'pending', 'accepted', 'scheduled', 'completed', 'rejected', 'cancelled']

const currentList = computed(() => {
  const base = tab.value === 'incoming' ? requests.asVolunteer : requests.asStudent
  if (statusFilter.value === 'all') return base
  return base.filter((r) => r.status === statusFilter.value)
})

const isLoading = computed(() =>
  tab.value === 'incoming' ? requests.loadingVolunteer : requests.loadingStudent
)

const canLoadMore = computed(() =>
  tab.value === 'incoming'
    ? requests.asVolunteer.length >= requests.volunteerLimit
    : requests.asStudent.length >= requests.studentLimit
)
</script>

<template>
  <div class="stack">
    <div class="row-between">
      <h1>Requests</h1>
      <RouterLink to="/requests/new" class="btn btn-primary">New request</RouterLink>
    </div>

    <div class="tabs">
      <button type="button" class="tab-btn" :class="{ active: tab === 'mine' }" @click="setTab('mine')">
        My requests
      </button>
      <button
        v-if="auth.isVolunteer"
        type="button"
        class="tab-btn"
        :class="{ active: tab === 'incoming' }"
        @click="setTab('incoming')"
      >
        Incoming
        <span v-if="requests.pendingIncomingCount > 0" class="badge badge-pending" style="margin-left: 0.35rem;">
          {{ requests.pendingIncomingCount }}
        </span>
      </button>
    </div>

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

    <LoadingState v-if="isLoading" label="Loading requests..." />
    <EmptyState
      v-else-if="currentList.length === 0"
      title="No requests found"
      :description="tab === 'incoming' ? 'Requests from students will appear here.' : 'Create a support request to get matched with a volunteer.'"
    >
      <template v-if="tab === 'mine'" #action>
        <RouterLink to="/requests/new" class="btn btn-primary btn-sm">Create request</RouterLink>
      </template>
    </EmptyState>
    <div v-else class="stack-sm">
      <RequestCard
        v-for="r in currentList"
        :key="r.id"
        :request="r"
        :role="tab === 'incoming' ? 'volunteer' : 'student'"
      />
      <div v-if="canLoadMore" style="text-align: center;">
        <BaseButton
          variant="secondary"
          @click="tab === 'incoming' ? requests.loadMoreVolunteer() : requests.loadMoreStudent()"
        >
          Load more
        </BaseButton>
      </div>
    </div>
  </div>
</template>
