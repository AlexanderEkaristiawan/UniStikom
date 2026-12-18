<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { doc, getDoc } from 'firebase/firestore'
import SlotPicker from '@/components/domain/SlotPicker.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import ErrorState from '@/components/ui/ErrorState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import { db } from '@/services/firebase'
import { useAuthStore } from '@/stores/auth'
import { useSessionsStore } from '@/stores/sessions'
import { useVolunteersStore } from '@/stores/volunteers'
import { DAY_SHORT, DURATIONS, MAX_RESCHEDULES, SUPPORT_MODES } from '@/utils/constants'
import { DAY_ORDER, generateStartTimes } from '@/utils/availability'
import { addDays, nowMinutesWita, todayWita } from '@/utils/dates'
import { validateHttpsUrl } from '@/utils/validators'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const sessions = useSessionsStore()
const volunteers = useVolunteersStore()

const isReschedule = computed(() => route.name === 'reschedule')
const loading = ref(true)
const loadError = ref('')
const requestDoc = ref(null)
const sessionDoc = ref(null)
const volunteerDoc = ref(null)
const busySlots = ref([])
const loadingSlots = ref(false)
const submitting = ref(false)

const minDate = todayWita()
const maxDate = addDays(minDate, 60)

const form = reactive({
  date: todayWita(),
  startTime: '',
  durationMin: 60,
  supportMode: 'virtual',
  meetingLink: '',
  location: ''
})
const linkError = ref('')

const allowedModes = computed(() => {
  const modes = volunteerDoc.value?.supportModes || ['virtual', 'f2f']
  return SUPPORT_MODES.filter((m) => modes.includes(m.value))
})

const availableTimes = computed(() =>
  generateStartTimes({
    availability: volunteerDoc.value?.availability || [],
    dateStr: form.date,
    durationMin: Number(form.durationMin),
    busy: busySlots.value,
    isToday: form.date === todayWita(),
    nowMin: nowMinutesWita()
  })
)

const availabilitySummary = computed(() => {
  const avail = volunteerDoc.value?.availability || []
  return DAY_ORDER.map((d) => {
    const ranges = avail.filter((r) => r.day === d).map((r) => `${r.start}–${r.end}`)
    return ranges.length ? `${DAY_SHORT[d]}: ${ranges.join(', ')}` : null
  }).filter(Boolean)
})

async function loadData() {
  loading.value = true
  loadError.value = ''
  try {
    const uid = auth.firebaseUser?.uid
    if (isReschedule.value) {
      const sSnap = await getDoc(doc(db, 'sessions', route.params.id))
      if (!sSnap.exists()) throw new Error('Session not found.')
      const s = { id: sSnap.id, ...sSnap.data() }
      if (s.studentId !== uid && s.volunteerId !== uid) throw new Error('Access denied.')
      if (s.status !== 'scheduled' || (s.rescheduleCount || 0) >= MAX_RESCHEDULES) {
        throw new Error('This session cannot be rescheduled.')
      }
      sessionDoc.value = s
      volunteerDoc.value = await volunteers.getVolunteer(s.volunteerId)
      form.date = s.date
      form.startTime = s.startTime
      form.durationMin = s.durationMin
      form.supportMode = s.supportMode
      form.meetingLink = s.meetingLink || ''
      form.location = s.location || ''
    } else {
      const rSnap = await getDoc(doc(db, 'supportRequests', route.params.id))
      if (!rSnap.exists()) throw new Error('Request not found.')
      const r = { id: rSnap.id, ...rSnap.data() }
      if (r.studentId !== uid && r.volunteerId !== uid) throw new Error('Access denied.')
      if (r.status !== 'accepted') throw new Error('Only accepted requests can be scheduled.')
      requestDoc.value = r
      volunteerDoc.value = await volunteers.getVolunteer(r.volunteerId)
      form.date = r.preferredDate >= minDate ? r.preferredDate : minDate
      form.startTime = r.preferredStart
      form.durationMin = r.durationMin
      form.supportMode = allowedModes.value.some((m) => m.value === r.supportMode)
        ? r.supportMode
        : allowedModes.value[0]?.value || 'virtual'
    }
    await loadBusyForDate()
  } catch (err) {
    loadError.value = err.message || 'Unable to load scheduling data.'
  } finally {
    loading.value = false
  }
}

async function loadBusyForDate() {
  if (!volunteerDoc.value || !form.date) return
  loadingSlots.value = true
  try {
    busySlots.value = await volunteers.getBusySlots(
      volunteerDoc.value.uid,
      form.date,
      isReschedule.value ? sessionDoc.value?.id : null
    )
    if (!availableTimes.value.includes(form.startTime)) {
      form.startTime = availableTimes.value[0] || ''
    }
  } finally {
    loadingSlots.value = false
  }
}

watch(() => [form.date, form.durationMin], () => {
  if (!loading.value) loadBusyForDate()
})

onMounted(loadData)

async function handleSubmit() {
  if (form.supportMode === 'virtual') {
    linkError.value = validateHttpsUrl(form.meetingLink)
    if (linkError.value) return
  } else {
    linkError.value = ''
  }
  if (!form.startTime) return

  submitting.value = true
  try {
    if (isReschedule.value) {
      await sessions.rescheduleSession({
        session: sessionDoc.value,
        date: form.date,
        startTime: form.startTime,
        durationMin: Number(form.durationMin),
        supportMode: form.supportMode,
        meetingLink: form.meetingLink,
        location: form.location
      })
      router.replace(`/sessions/${sessionDoc.value.id}`)
    } else {
      const newId = await sessions.scheduleSession({
        request: requestDoc.value,
        date: form.date,
        startTime: form.startTime,
        durationMin: Number(form.durationMin),
        supportMode: form.supportMode,
        meetingLink: form.meetingLink,
        location: form.location
      })
      router.replace(`/sessions/${newId}`)
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="stack" style="max-width: 720px;">
    <h1>{{ isReschedule ? 'Reschedule session' : 'Schedule session' }}</h1>

    <LoadingState v-if="loading" label="Loading availability..." />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="loadData" />

    <template v-else>
      <div class="card stack-sm">
        <strong>{{ volunteerDoc?.displayName }}'s weekly availability (WITA)</strong>
        <div v-if="availabilitySummary.length" class="row" style="gap: var(--space-2);">
          <span v-for="line in availabilitySummary" :key="line" class="badge badge-muted">{{ line }}</span>
        </div>
        <div v-else class="muted" style="font-size: var(--fs-sm);">No availability ranges configured.</div>
      </div>

      <form class="card stack" @submit.prevent="handleSubmit">
        <div class="grid-2">
          <BaseInput
            v-model="form.date"
            label="Date"
            type="date"
            :min="minDate"
            :max="maxDate"
            required
          />
          <BaseSelect
            :model-value="form.durationMin"
            label="Duration"
            :options="DURATIONS.map((d) => ({ value: d, label: `${d} minutes` }))"
            @update:model-value="form.durationMin = Number($event)"
          />
        </div>

        <SlotPicker v-model="form.startTime" :slots="availableTimes" :loading="loadingSlots" />

        <BaseSelect
          v-model="form.supportMode"
          label="Support mode"
          :options="allowedModes"
        />

        <BaseInput
          v-if="form.supportMode === 'virtual'"
          v-model="form.meetingLink"
          label="Meeting link (optional)"
          placeholder="https://meet.google.com/..."
          :error="linkError"
          hint="Must start with https://"
        />

        <BaseInput
          v-else
          v-model="form.location"
          label="Campus location (optional)"
          placeholder="e.g. Library Study Room 2"
          :maxlength="120"
        />

        <div class="row-between">
          <BaseButton variant="secondary" @click="router.back()">Back</BaseButton>
          <BaseButton type="submit" :loading="submitting" :disabled="!form.startTime">
            {{ isReschedule ? 'Confirm reschedule' : 'Confirm schedule' }}
          </BaseButton>
        </div>
      </form>
    </template>
  </div>
</template>
