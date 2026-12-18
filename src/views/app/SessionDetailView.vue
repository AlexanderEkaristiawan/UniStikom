<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FeedbackForm from '@/components/domain/FeedbackForm.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import StarRating from '@/components/ui/StarRating.vue'
import StatusBadge from '@/components/ui/StatusBadge.vue'
import { useAuthStore } from '@/stores/auth'
import { useSessionsStore } from '@/stores/sessions'
import { useUiStore } from '@/stores/ui'
import { MAX_RESCHEDULES } from '@/utils/constants'
import { formatDate, formatTimestamp, hasSessionStarted, isPastSlot } from '@/utils/dates'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const sessions = useSessionsStore()
const ui = useUiStore()

const session = ref(null)
const feedback = ref(null)
const loading = ref(true)
const cancelReason = ref('')
const busy = ref(false)

const unsub = sessions.watchSession(route.params.id, async (docData) => {
  session.value = docData
  loading.value = false
  if (docData?.hasFeedback) {
    feedback.value = await sessions.getFeedback(docData.id)
  }
})
onUnmounted(unsub)

watch(
  () => session.value?.hasFeedback,
  async (has) => {
    if (has && session.value?.id) {
      feedback.value = await sessions.getFeedback(session.value.id)
    }
  }
)

const uid = computed(() => auth.firebaseUser?.uid || '')
const isStudent = computed(() => session.value?.studentId === uid.value)
const isVolunteer = computed(() => session.value?.volunteerId === uid.value)
const isParticipant = computed(() => isStudent.value || isVolunteer.value)

const beforeStart = computed(() =>
  session.value ? !isPastSlot(session.value.date, session.value.startTime) : false
)
const canReschedule = computed(() =>
  isParticipant.value &&
  session.value?.status === 'scheduled' &&
  (session.value?.rescheduleCount || 0) < MAX_RESCHEDULES &&
  beforeStart.value
)
const canCancel = computed(() =>
  isParticipant.value && session.value?.status === 'scheduled' && beforeStart.value
)
const canComplete = computed(() =>
  isVolunteer.value &&
  session.value?.status === 'scheduled' &&
  hasSessionStarted(session.value.date, session.value.startTime)
)

const safeMeetingUrl = computed(() => {
  const url = session.value?.meetingLink || ''
  return url.startsWith('https://') ? url : ''
})

async function handleCancel() {
  const ok = await ui.confirm({
    title: 'Cancel this session?',
    message: 'The request will re-open so a new session can be scheduled.',
    confirmText: 'Cancel session',
    danger: true
  })
  if (!ok) return
  busy.value = true
  try {
    await sessions.cancelSession(session.value, cancelReason.value)
  } finally {
    busy.value = false
  }
}

async function handleComplete() {
  const ok = await ui.confirm({
    title: 'Mark session as completed?',
    message: 'The student will be invited to leave feedback.',
    confirmText: 'Mark completed'
  })
  if (!ok) return
  busy.value = true
  try {
    await sessions.completeSession(session.value)
  } finally {
    busy.value = false
  }
}

async function handleFeedback({ rating, comment }) {
  busy.value = true
  try {
    await sessions.submitFeedback({ session: session.value, rating, comment })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="stack" style="max-width: 760px;">
    <LoadingState v-if="loading" label="Loading session..." />
    <ErrorState v-else-if="!session" message="Session not found." @retry="router.push('/sessions')" />

    <template v-else>
      <div class="row-between">
        <div>
          <span class="muted" style="font-size: var(--fs-sm);">{{ session.categoryName }}</span>
          <h1 style="margin-bottom: 0;">Support session</h1>
        </div>
        <StatusBadge :status="session.status" />
      </div>

      <div class="card stack-sm">
        <div class="grid-2">
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Date &amp; time</div>
            <strong>{{ formatDate(session.date) }} &middot; {{ session.startTime }}–{{ session.endTime }} WITA</strong>
          </div>
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Duration &amp; mode</div>
            <strong>
              {{ session.durationMin }} min &middot; {{ session.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }}
            </strong>
          </div>
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Student</div>
            <strong>{{ session.studentName }}</strong>
          </div>
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Volunteer</div>
            <strong>{{ session.volunteerName }}</strong>
          </div>
        </div>

        <div v-if="session.supportMode === 'virtual' && safeMeetingUrl">
          <div class="muted" style="font-size: var(--fs-xs);">Meeting link</div>
          <a :href="safeMeetingUrl" target="_blank" rel="noopener noreferrer">{{ safeMeetingUrl }}</a>
        </div>
        <div v-else-if="session.supportMode === 'f2f' && session.location">
          <div class="muted" style="font-size: var(--fs-xs);">Location</div>
          <strong>{{ session.location }}</strong>
        </div>

        <div class="row-between muted" style="font-size: var(--fs-xs);">
          <span>Rescheduled {{ session.rescheduleCount || 0 }} / {{ MAX_RESCHEDULES }} times</span>
          <RouterLink :to="`/requests/${session.requestId}`">View original request</RouterLink>
        </div>

        <div v-if="session.cancelReason" class="banner banner-warning">
          <strong>Cancellation reason:</strong> {{ session.cancelReason }}
        </div>
      </div>

      <div v-if="isParticipant && session.status === 'scheduled'" class="card stack">
        <h2>Actions</h2>
        <div class="row">
          <RouterLink v-if="canReschedule" :to="`/sessions/${session.id}/reschedule`" class="btn btn-secondary">
            Reschedule
          </RouterLink>
          <BaseButton v-if="canComplete" :loading="busy" @click="handleComplete">
            Mark as completed
          </BaseButton>
        </div>

        <template v-if="canCancel">
          <hr class="divider" />
          <BaseTextarea
            v-model="cancelReason"
            label="Cancellation reason (optional)"
            :maxlength="300"
            :rows="2"
          />
          <div>
            <BaseButton variant="danger" :loading="busy" @click="handleCancel">Cancel session</BaseButton>
          </div>
        </template>
      </div>

      <div v-if="session.status === 'completed'" class="card stack">
        <h2>Feedback</h2>
        <FeedbackForm
          v-if="isStudent && !session.hasFeedback"
          :loading="busy"
          @submit="handleFeedback"
        />
        <div v-else-if="session.hasFeedback && feedback" class="stack-sm">
          <div class="row-between">
            <strong>{{ feedback.studentName }}</strong>
            <StarRating :model-value="feedback.rating" readonly />
          </div>
          <p v-if="feedback.comment" style="margin: 0;">{{ feedback.comment }}</p>
          <div class="muted" style="font-size: var(--fs-xs);">Submitted {{ formatTimestamp(feedback.createdAt) }}</div>
        </div>
        <div v-else class="muted">Awaiting feedback from the student.</div>
      </div>
    </template>
  </div>
</template>
