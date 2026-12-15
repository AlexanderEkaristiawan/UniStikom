<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import RequestTimeline from '@/components/domain/RequestTimeline.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useRequestsStore } from '@/stores/requests'
import { useUiStore } from '@/stores/ui'
import { formatDate } from '@/utils/dates'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const requests = useRequestsStore()
const ui = useUiStore()

const request = ref(null)
const loading = ref(true)
const note = ref('')
const busy = ref(false)

const unsub = requests.watchRequest(route.params.id, (docData) => {
  request.value = docData
  loading.value = false
})
onUnmounted(unsub)

const uid = computed(() => auth.firebaseUser?.uid || '')
const isStudent = computed(() => request.value?.studentId === uid.value)
const isVolunteer = computed(() => request.value?.volunteerId === uid.value)
const isParticipant = computed(() => isStudent.value || isVolunteer.value)

async function handleRespond(status) {
  const ok = await ui.confirm({
    title: status === 'accepted' ? 'Accept this request?' : 'Decline this request?',
    message: status === 'accepted'
      ? 'You or the student can then schedule a session.'
      : 'The student will be notified that you declined.',
    confirmText: status === 'accepted' ? 'Accept' : 'Decline',
    danger: status === 'rejected'
  })
  if (!ok) return
  busy.value = true
  try {
    await requests.respond(request.value.id, status, note.value)
  } finally {
    busy.value = false
  }
}

async function handleCancel() {
  const ok = await ui.confirm({
    title: 'Cancel this request?',
    message: 'The volunteer will be notified.',
    confirmText: 'Cancel request',
    danger: true
  })
  if (!ok) return
  busy.value = true
  try {
    await requests.cancelRequest(request.value.id, note.value)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="stack" style="max-width: 820px;">
    <LoadingState v-if="loading" label="Loading request..." />
    <ErrorState v-else-if="!request" message="Request not found." @retry="router.push('/requests')" />
    <template v-else>
      <div class="row-between">
        <div>
          <span class="muted" style="font-size: var(--fs-sm);">{{ request.categoryName }}</span>
          <h1 style="margin-bottom: 0;">{{ request.title }}</h1>
        </div>
        <StatusBadge :status="request.status" />
      </div>

      <div class="grid-2">
        <div class="card stack-sm">
          <h2>Details</h2>
          <p style="margin: 0; white-space: pre-line;">{{ request.description }}</p>
          <hr class="divider" />
          <div class="stack-sm" style="font-size: var(--fs-sm);">
            <div><strong>Student:</strong> {{ request.studentName }}</div>
            <div><strong>Volunteer:</strong> {{ request.volunteerName }}</div>
            <div>
              <strong>Preferred time:</strong>
              {{ formatDate(request.preferredDate) }} &middot; {{ request.preferredStart }} WITA ({{ request.durationMin }} min)
            </div>
            <div><strong>Mode:</strong> {{ request.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }}</div>
            <div v-if="request.responseNote"><strong>Volunteer note:</strong> {{ request.responseNote }}</div>
            <div v-if="request.cancelReason"><strong>Cancellation reason:</strong> {{ request.cancelReason }}</div>
          </div>
        </div>

        <div class="card stack-sm">
          <h2>Progress</h2>
          <RequestTimeline :request="request" />
        </div>
      </div>

      <!-- Actions for participants only -->
      <div v-if="isParticipant" class="card stack">
        <template v-if="isVolunteer && request.status === 'pending'">
          <BaseTextarea
            v-model="note"
            label="Optional note or reason"
            placeholder="Add a short message for the student..."
            :maxlength="300"
            :rows="2"
          />
          <div class="row">
            <BaseButton :loading="busy" @click="handleRespond('accepted')">Accept request</BaseButton>
            <BaseButton variant="danger" :loading="busy" @click="handleRespond('rejected')">Decline</BaseButton>
          </div>
        </template>

        <template v-else-if="isStudent && request.status === 'pending'">
          <BaseTextarea
            v-model="note"
            label="Optional cancellation reason"
            :maxlength="300"
            :rows="2"
          />
          <div>
            <BaseButton variant="danger" :loading="busy" @click="handleCancel">Cancel request</BaseButton>
          </div>
        </template>

        <template v-else-if="request.status === 'accepted'">
          <div class="row">
            <RouterLink :to="`/requests/${request.id}/schedule`" class="btn btn-primary">
              Schedule session
            </RouterLink>
            <BaseButton v-if="isStudent" variant="danger" :loading="busy" @click="handleCancel">
              Cancel request
            </BaseButton>
          </div>
        </template>

        <template v-else-if="(request.status === 'scheduled' || request.status === 'completed') && request.sessionId">
          <div>
            <RouterLink :to="`/sessions/${request.sessionId}`" class="btn btn-primary">
              View session
            </RouterLink>
          </div>
        </template>
      </div>
    </template>
  </div>
</template>
