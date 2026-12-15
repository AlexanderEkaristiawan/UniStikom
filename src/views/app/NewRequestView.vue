<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import VolunteerCard from '@/components/domain/VolunteerCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import Stepper from '@/components/ui/Stepper.vue'
import { useRequestDraftStore } from '@/stores/requestDraft'
import { useRequestsStore } from '@/stores/requests'
import { useVolunteersStore } from '@/stores/volunteers'
import { DURATIONS, SUPPORT_MODES } from '@/utils/constants'
import { addDays, formatDate, isPastSlot, timeOptions30Min, todayWita } from '@/utils/dates'

const router = useRouter()
const draftStore = useRequestDraftStore()
const requestsStore = useRequestsStore()
const volunteersStore = useVolunteersStore()

const draft = computed(() => draftStore.draft)
const steps = ['What do you need?', 'Preferences', 'Find a volunteer', 'Review & submit']

const minDate = todayWita()
const maxDate = addDays(minDate, 30)
const startTimes = timeOptions30Min()
const durationOptions = DURATIONS.map((d) => ({ value: d, label: `${d} minutes` }))

const stepErrors = reactive({
  categoryId: '',
  title: '',
  description: '',
  preferredDate: '',
  preferredStart: ''
})

const filters = reactive({
  keyword: '',
  supportMode: draft.value.supportMode || 'virtual',
  availableOnly: true,
  minRating: 0
})

const searching = ref(false)
const results = ref([])
const submitting = ref(false)

onMounted(async () => {
  await volunteersStore.loadCategories(false)
  if (!draft.value.categoryId && volunteersStore.categories.length > 0) {
    draft.value.categoryId = volunteersStore.categories[0].id
    draft.value.categoryName = volunteersStore.categories[0].name
  }
  if (draft.value.step === 3) {
    await runSearch()
  }
})

function onCategoryChange(id) {
  draft.value.categoryId = id
  const cat = volunteersStore.categories.find((c) => c.id === id)
  draft.value.categoryName = cat?.name || ''
}

function validateStep1() {
  stepErrors.categoryId = draft.value.categoryId ? '' : 'Please select a category.'
  const t = draft.value.title.trim()
  stepErrors.title = t.length >= 3 && t.length <= 100 ? '' : 'Title must be 3–100 characters.'
  const d = draft.value.description.trim()
  stepErrors.description = d.length >= 10 && d.length <= 1000 ? '' : 'Description must be 10–1000 characters.'
  return !stepErrors.categoryId && !stepErrors.title && !stepErrors.description
}

function validateStep2() {
  const date = draft.value.preferredDate
  stepErrors.preferredDate = date >= minDate && date <= maxDate ? '' : 'Pick a date within the next 30 days.'
  stepErrors.preferredStart = isPastSlot(date, draft.value.preferredStart)
    ? 'Please choose a future start time.'
    : ''
  return !stepErrors.preferredDate && !stepErrors.preferredStart
}

async function nextStep() {
  if (draft.value.step === 1 && !validateStep1()) return
  if (draft.value.step === 2) {
    if (!validateStep2()) return
    filters.supportMode = draft.value.supportMode
    draft.value.step = 3
    await runSearch()
    return
  }
  if (draft.value.step === 3) {
    if (!draft.value.volunteerId) return
    draft.value.step = 4
    return
  }
}

async function runSearch() {
  searching.value = true
  try {
    results.value = await volunteersStore.searchVolunteers({
      categoryId: draft.value.categoryId,
      supportMode: filters.supportMode,
      keyword: filters.keyword,
      availableOnly: filters.availableOnly,
      minRating: Number(filters.minRating),
      preferredDate: draft.value.preferredDate,
      preferredStart: draft.value.preferredStart,
      durationMin: Number(draft.value.durationMin)
    })
  } finally {
    searching.value = false
  }
}

function selectVolunteer(v) {
  draft.value.volunteerId = v.uid
  draft.value.volunteerName = v.displayName
  draft.value.volunteerSnapshot = v
}

async function handleSubmit() {
  submitting.value = true
  try {
    const id = await requestsStore.createRequest({
      volunteerId: draft.value.volunteerId,
      volunteerName: draft.value.volunteerName,
      categoryId: draft.value.categoryId,
      categoryName: draft.value.categoryName,
      title: draft.value.title,
      description: draft.value.description,
      preferredDate: draft.value.preferredDate,
      preferredStart: draft.value.preferredStart,
      durationMin: Number(draft.value.durationMin),
      supportMode: draft.value.supportMode
    })
    draftStore.reset()
    router.replace(`/requests/${id}`)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="stack" style="max-width: 820px;">
    <h1>New support request</h1>
    <Stepper :steps="steps" :current="draft.step" />

    <!-- Step 1 -->
    <div v-if="draft.step === 1" class="card stack">
      <div class="banner banner-info">
        UniStikom is for <strong>non-sensitive</strong> peer support only.
        <RouterLink to="/code-of-conduct" target="_blank" rel="noopener noreferrer">Code of Conduct</RouterLink>
      </div>

      <BaseSelect
        :model-value="draft.categoryId"
        label="Category"
        :options="volunteersStore.categories.map((c) => ({ value: c.id, label: c.name }))"
        :error="stepErrors.categoryId"
        required
        @update:model-value="onCategoryChange"
      />

      <BaseInput
        v-model="draft.title"
        label="Title"
        placeholder="e.g. Help understanding JavaScript async/await"
        :maxlength="100"
        :error="stepErrors.title"
        required
      />

      <BaseTextarea
        v-model="draft.description"
        label="Describe what you need help with"
        placeholder="Share context, what you've tried, and your goal..."
        :maxlength="1000"
        :error="stepErrors.description"
        required
      />

      <div class="row-between">
        <RouterLink to="/requests" class="btn btn-ghost">Cancel</RouterLink>
        <BaseButton @click="nextStep">Next: Preferences</BaseButton>
      </div>
    </div>

    <!-- Step 2 -->
    <div v-if="draft.step === 2" class="card stack">
      <div class="grid-2">
        <BaseInput
          v-model="draft.preferredDate"
          label="Preferred date"
          type="date"
          :min="minDate"
          :max="maxDate"
          :error="stepErrors.preferredDate"
          required
        />

        <BaseSelect
          v-model="draft.preferredStart"
          label="Preferred start time (WITA)"
          :options="startTimes"
          :error="stepErrors.preferredStart"
          required
        />
      </div>

      <div class="grid-2">
        <BaseSelect
          :model-value="draft.durationMin"
          label="Duration"
          :options="durationOptions"
          @update:model-value="draft.durationMin = Number($event)"
        />

        <BaseSelect
          v-model="draft.supportMode"
          label="Preferred mode"
          :options="SUPPORT_MODES"
        />
      </div>

      <div class="row-between">
        <BaseButton variant="secondary" @click="draft.step = 1">Back</BaseButton>
        <BaseButton @click="nextStep">Next: Find a volunteer</BaseButton>
      </div>
    </div>

    <!-- Step 3 -->
    <div v-if="draft.step === 3" class="stack">
      <div class="card stack-sm">
        <h3>Filter volunteers</h3>
        <div class="grid-3">
          <BaseInput
            v-model="filters.keyword"
            label="Skill or interest"
            placeholder="e.g. Python"
          />
          <BaseSelect
            v-model="filters.supportMode"
            label="Support mode"
            :options="[{ value: '', label: 'Any mode' }, ...SUPPORT_MODES]"
          />
          <BaseSelect
            :model-value="filters.minRating"
            label="Minimum rating"
            :options="[
              { value: 0, label: 'Any rating' },
              { value: 3, label: '3+ stars' },
              { value: 4, label: '4+ stars' }
            ]"
            @update:model-value="filters.minRating = Number($event)"
          />
        </div>
        <div class="row-between">
          <label class="row" style="gap: var(--space-2); cursor: pointer;">
            <input v-model="filters.availableOnly" type="checkbox" style="width: 18px; height: 18px;" />
            <span>Available at my preferred time</span>
          </label>
          <BaseButton variant="secondary" size="sm" @click="runSearch">Apply filters</BaseButton>
        </div>
      </div>

      <LoadingState v-if="searching" label="Searching volunteers..." />
      <EmptyState
        v-else-if="results.length === 0"
        title="No matching volunteers found"
        description="Try turning off 'Available at my preferred time' or widening your filters."
      />
      <div v-else class="stack-sm">
        <VolunteerCard
          v-for="v in results"
          :key="v.uid"
          :volunteer="v"
          :preferred-date="draft.preferredDate"
          :selected="draft.volunteerId === v.uid"
          @select="selectVolunteer"
        />
      </div>

      <div class="row-between">
        <BaseButton variant="secondary" @click="draft.step = 2">Back</BaseButton>
        <BaseButton :disabled="!draft.volunteerId" @click="nextStep">Next: Review</BaseButton>
      </div>
    </div>

    <!-- Step 4 -->
    <div v-if="draft.step === 4" class="card stack">
      <h2>Review &amp; submit</h2>
      <dl class="review-list">
        <dt>Category</dt><dd>{{ draft.categoryName }}</dd>
        <dt>Title</dt><dd>{{ draft.title }}</dd>
        <dt>Description</dt><dd>{{ draft.description }}</dd>
        <dt>Preferred time</dt>
        <dd>{{ formatDate(draft.preferredDate) }} at {{ draft.preferredStart }} WITA ({{ draft.durationMin }} min)</dd>
        <dt>Mode</dt><dd>{{ draft.supportMode === 'f2f' ? 'Face-to-face' : 'Virtual' }}</dd>
        <dt>Selected volunteer</dt><dd>{{ draft.volunteerName }}</dd>
      </dl>

      <div class="row-between">
        <BaseButton variant="secondary" @click="draft.step = 3">Back</BaseButton>
        <BaseButton :loading="submitting" @click="handleSubmit">Submit request</BaseButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.review-list {
  display: grid;
  grid-template-columns: 150px 1fr;
  gap: var(--space-2) var(--space-4);
  margin: 0;
}
.review-list dt {
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
  font-weight: 600;
}
.review-list dd {
  margin: 0;
}
@media (max-width: 639px) {
  .review-list {
    grid-template-columns: 1fr;
  }
}
</style>
