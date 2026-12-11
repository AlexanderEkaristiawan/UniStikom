<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { collection, getDocs, limit, orderBy, query, where } from 'firebase/firestore'
import AvailabilityEditor from '@/components/domain/AvailabilityEditor.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import StarRating from '@/components/ui/StarRating.vue'
import TagInput from '@/components/ui/TagInput.vue'
import { db } from '@/services/firebase'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { useVolunteersStore } from '@/stores/volunteers'
import { validateAvailabilityList } from '@/utils/availability'
import { SUPPORT_MODES } from '@/utils/constants'
import { formatTimestamp } from '@/utils/dates'

const auth = useAuthStore()
const volunteers = useVolunteersStore()
const ui = useUiStore()

const showForm = ref(false)
const saving = ref(false)
const recentFeedback = ref([])

const form = reactive({
  categories: [],
  skills: [],
  interests: [],
  supportModes: ['virtual'],
  availability: [],
  bio: '',
  isActive: true
})

const errors = reactive({
  categories: '',
  supportModes: '',
  availability: ''
})

function syncFromProfile() {
  const v = auth.volunteerProfile
  if (v) {
    showForm.value = true
    form.categories = [...(v.categories || [])]
    form.skills = [...(v.skills || [])]
    form.interests = [...(v.interests || [])]
    form.supportModes = [...(v.supportModes || ['virtual'])]
    form.availability = JSON.parse(JSON.stringify(v.availability || []))
    form.bio = v.bio || auth.profile?.bio || ''
    form.isActive = Boolean(v.isActive)
  } else {
    form.bio = auth.profile?.bio || ''
  }
}

watch(() => auth.volunteerProfile, syncFromProfile, { immediate: true })

onMounted(async () => {
  await volunteers.loadCategories(false)
  if (auth.firebaseUser?.uid) {
    const q = query(
      collection(db, 'feedback'),
      where('volunteerId', '==', auth.firebaseUser.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    )
    const snap = await getDocs(q)
    recentFeedback.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  }
})

function toggleCategory(id) {
  const idx = form.categories.indexOf(id)
  if (idx >= 0) form.categories.splice(idx, 1)
  else if (form.categories.length < 10) form.categories.push(id)
}

function toggleMode(val) {
  const idx = form.supportModes.indexOf(val)
  if (idx >= 0) form.supportModes.splice(idx, 1)
  else form.supportModes.push(val)
}

function validate() {
  errors.categories = form.categories.length >= 1 ? '' : 'Select at least 1 support category.'
  errors.supportModes = form.supportModes.length >= 1 ? '' : 'Select at least 1 support mode.'
  if (form.isActive && form.availability.length === 0) {
    errors.availability = 'Add at least 1 availability slot while accepting requests.'
  } else {
    errors.availability = validateAvailabilityList(form.availability)
  }
  return !errors.categories && !errors.supportModes && !errors.availability
}

async function handleSave() {
  if (!validate()) return
  saving.value = true
  try {
    await volunteers.saveVolunteerProfile({
      displayName: auth.profile?.fullName || 'Student',
      programme: auth.profile?.programme || null,
      bio: form.bio.trim(),
      categories: form.categories,
      skills: form.skills,
      interests: form.interests,
      supportModes: form.supportModes,
      availability: form.availability,
      isActive: form.isActive
    })
  } finally {
    saving.value = false
  }
}

async function handleStopVolunteering() {
  const ok = await ui.confirm({
    title: 'Stop volunteering?',
    message: 'Your volunteer profile will be paused. Existing requests and sessions will remain.',
    confirmText: 'Stop volunteering',
    danger: true
  })
  if (!ok) return
  await volunteers.stopVolunteering()
}
</script>

<template>
  <div class="stack" style="max-width: 820px;">
    <h1>Volunteer profile</h1>

    <div v-if="!auth.isVolunteer && !showForm" class="card stack">
      <h2>Help other students and build your experience</h2>
      <p class="muted">
        Peer volunteers help fellow STIKOM Bali students with coursework, technology, campus orientation, and student life.
        Remember to follow the <RouterLink to="/code-of-conduct">Code of Conduct</RouterLink> (non-sensitive topics only, never complete graded work).
      </p>
      <div>
        <BaseButton @click="showForm = true">Become a volunteer</BaseButton>
      </div>
    </div>

    <template v-else>
      <div v-if="auth.volunteerProfile" class="card row-between">
        <div class="row" style="gap: var(--space-6);">
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Completed sessions</div>
            <strong>{{ auth.volunteerProfile.completedCount || 0 }}</strong>
          </div>
          <div>
            <div class="muted" style="font-size: var(--fs-xs);">Average rating</div>
            <strong>
              {{ auth.volunteerProfile.ratingCount > 0 ? `${auth.volunteerProfile.ratingAvg} / 5 (${auth.volunteerProfile.ratingCount})` : 'No ratings yet' }}
            </strong>
          </div>
        </div>
        <BaseButton
          variant="secondary"
          size="sm"
          @click="volunteers.setActive(!auth.volunteerProfile.isActive)"
        >
          {{ auth.volunteerProfile.isActive ? 'Pause requests' : 'Resume requests' }}
        </BaseButton>
      </div>

      <form class="card stack" @submit.prevent="handleSave">
        <div class="field">
          <label>Support categories *</label>
          <div class="grid-2">
            <label v-for="cat in volunteers.categories" :key="cat.id" class="cat-check">
              <input
                type="checkbox"
                :checked="form.categories.includes(cat.id)"
                @change="toggleCategory(cat.id)"
              />
              <div>
                <strong>{{ cat.name }}</strong>
                <div class="muted" style="font-size: var(--fs-xs);">{{ cat.description }}</div>
              </div>
            </label>
          </div>
          <span v-if="errors.categories" class="field-error" role="alert">{{ errors.categories }}</span>
        </div>

        <TagInput
          v-model="form.skills"
          label="Skills (up to 10)"
          placeholder="e.g. Python, Calculus, Git"
          hint="Press Enter or click Add"
        />

        <TagInput
          v-model="form.interests"
          label="Interests (up to 10)"
          placeholder="e.g. Web dev, Design, Study groups"
        />

        <div class="field">
          <label>Support modes *</label>
          <div class="row">
            <label v-for="m in SUPPORT_MODES" :key="m.value" class="mode-check">
              <input
                type="checkbox"
                :checked="form.supportModes.includes(m.value)"
                @change="toggleMode(m.value)"
              />
              <span>{{ m.label }}</span>
            </label>
          </div>
          <span v-if="errors.supportModes" class="field-error" role="alert">{{ errors.supportModes }}</span>
        </div>

        <BaseTextarea
          v-model="form.bio"
          label="Volunteer bio"
          placeholder="Describe how you can help other students..."
          :maxlength="300"
        />

        <div class="field">
          <label>Weekly availability (WITA, 30-min steps)</label>
          <AvailabilityEditor v-model="form.availability" :error="errors.availability" />
        </div>

        <label class="mode-check">
          <input v-model="form.isActive" type="checkbox" />
          <span>Accepting new support requests</span>
        </label>

        <div class="row-between">
          <BaseButton
            v-if="auth.isVolunteer"
            type="button"
            variant="danger"
            @click="handleStopVolunteering"
          >
            Stop volunteering
          </BaseButton>
          <BaseButton type="submit" :loading="saving">Save volunteer profile</BaseButton>
        </div>
      </form>

      <section v-if="recentFeedback.length > 0" class="card stack-sm">
        <h2>Recent feedback</h2>
        <div v-for="fb in recentFeedback" :key="fb.id" class="fb-item">
          <div class="row-between">
            <strong>{{ fb.studentName }}</strong>
            <StarRating :model-value="fb.rating" readonly />
          </div>
          <p v-if="fb.comment" style="margin: var(--space-1) 0 0; font-size: var(--fs-sm);">{{ fb.comment }}</p>
          <div class="muted" style="font-size: var(--fs-xs);">{{ formatTimestamp(fb.createdAt) }}</div>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
.cat-check {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  cursor: pointer;
}
.cat-check input,
.mode-check input {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}
.mode-check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  cursor: pointer;
}
.fb-item {
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border);
}
.fb-item:last-child {
  border-bottom: none;
}
</style>
