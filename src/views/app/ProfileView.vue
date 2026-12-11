<script setup>
import { reactive, ref, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseSelect from '@/components/ui/BaseSelect.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { useAuthStore } from '@/stores/auth'
import { formatTimestamp } from '@/utils/dates'
import { validateFullName } from '@/utils/validators'

const auth = useAuthStore()

const form = reactive({
  fullName: '',
  programme: '',
  yearOfStudy: '',
  bio: '',
  notifyByEmail: true
})

const errors = reactive({
  fullName: '',
  programme: ''
})

const saving = ref(false)
const yearOptions = [
  { value: '', label: 'Not specified' },
  ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Year ${i + 1}` }))
]

watch(
  () => auth.profile,
  (p) => {
    if (!p) return
    form.fullName = p.fullName || ''
    form.programme = p.programme || ''
    form.yearOfStudy = p.yearOfStudy ? String(p.yearOfStudy) : ''
    form.bio = p.bio || ''
    form.notifyByEmail = p.notifyByEmail !== false
  },
  { immediate: true }
)

async function handleSave() {
  errors.fullName = validateFullName(form.fullName)
  errors.programme = form.programme.trim().length > 100 ? 'Programme must be 100 characters or fewer.' : ''
  if (errors.fullName || errors.programme) return

  saving.value = true
  try {
    await auth.updateProfile({
      fullName: form.fullName.trim(),
      programme: form.programme.trim() || null,
      yearOfStudy: form.yearOfStudy ? Number(form.yearOfStudy) : null,
      bio: form.bio.trim(),
      notifyByEmail: Boolean(form.notifyByEmail)
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="stack" style="max-width: 680px;">
    <h1>My profile</h1>

    <div class="card stack-sm">
      <h2>Account details</h2>
      <div class="grid-3">
        <div>
          <div class="muted" style="font-size: var(--fs-xs);">Student ID</div>
          <strong>{{ auth.profile?.studentId || '—' }}</strong>
        </div>
        <div>
          <div class="muted" style="font-size: var(--fs-xs);">Email</div>
          <strong>{{ auth.profile?.email || '—' }}</strong>
        </div>
        <div>
          <div class="muted" style="font-size: var(--fs-xs);">Role</div>
          <strong style="text-transform: capitalize;">{{ auth.profile?.role || 'student' }}</strong>
        </div>
      </div>
      <div class="muted" style="font-size: var(--fs-xs);">
        Last login: {{ formatTimestamp(auth.profile?.lastLoginAt) }}
      </div>
    </div>

    <form class="card stack" @submit.prevent="handleSave">
      <h2>Edit profile</h2>

      <BaseInput
        v-model="form.fullName"
        label="Full name"
        :error="errors.fullName"
        required
      />

      <div class="grid-2">
        <BaseInput
          v-model="form.programme"
          label="Programme / Major"
          placeholder="e.g. Sistem Informasi"
          :error="errors.programme"
        />
        <BaseSelect
          v-model="form.yearOfStudy"
          label="Year of study"
          :options="yearOptions"
        />
      </div>

      <BaseTextarea
        v-model="form.bio"
        label="Short bio"
        placeholder="Tell fellow students a little about yourself..."
        :maxlength="300"
      />

      <label class="switch-row">
        <input v-model="form.notifyByEmail" type="checkbox" />
        <span>Email me about requests and sessions</span>
      </label>

      <div>
        <BaseButton type="submit" :loading="saving">Save changes</BaseButton>
      </div>
    </form>
  </div>
</template>

<style scoped>
.switch-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  cursor: pointer;
}
.switch-row input {
  width: 20px;
  height: 20px;
}
</style>
