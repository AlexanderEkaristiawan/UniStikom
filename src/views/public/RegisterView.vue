<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { validateEmail, validateFullName, validateStudentId } from '@/utils/validators'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()

const form = reactive({
  studentId: '',
  fullName: '',
  email: '',
  acceptConduct: false
})

const errors = reactive({
  studentId: '',
  fullName: '',
  email: '',
  acceptConduct: ''
})

const submitting = ref(false)
const serverError = ref('')
const accountExists = ref(false)

function validateField(name) {
  if (name === 'studentId') errors.studentId = validateStudentId(form.studentId)
  if (name === 'fullName') errors.fullName = validateFullName(form.fullName)
  if (name === 'email') errors.email = validateEmail(form.email)
  if (name === 'acceptConduct') {
    errors.acceptConduct = form.acceptConduct ? '' : 'You must agree to the Code of Conduct.'
  }
}

async function handleSubmit() {
  validateField('studentId')
  validateField('fullName')
  validateField('email')
  validateField('acceptConduct')
  if (errors.studentId || errors.fullName || errors.email || errors.acceptConduct) return

  submitting.value = true
  serverError.value = ''
  accountExists.value = false

  try {
    const res = await auth.registerStart({
      studentId: form.studentId.trim(),
      fullName: form.fullName.trim(),
      email: form.email.trim().toLowerCase(),
      acceptConduct: form.acceptConduct
    })
    ui.toast(`We sent a 6-digit code to ${res.maskedEmail}`, 'info')
    router.push({
      path: '/verify-email',
      query: { email: res.email, masked: res.maskedEmail }
    })
  } catch (err) {
    serverError.value = err.userMessage || 'Registration failed. Please try again.'
    accountExists.value = err.code === 'ACCOUNT_EXISTS'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card stack">
      <div>
        <h1>Create your account</h1>
        <p class="muted">We'll email you a 6-digit code to verify your address before you set a password.</p>
      </div>

      <form class="stack" @submit.prevent="handleSubmit">
        <BaseInput
          v-model="form.studentId"
          label="Student ID"
          placeholder="e.g. 260020123"
          hint="6–9 digits starting with your enrollment year"
          :error="errors.studentId"
          required
          @blur="validateField('studentId')"
        />

        <BaseInput
          v-model="form.fullName"
          label="Full name"
          placeholder="Your full name"
          autocomplete="name"
          :error="errors.fullName"
          required
          @blur="validateField('fullName')"
        />

        <BaseInput
          v-model="form.email"
          label="Email address"
          type="email"
          placeholder="you@example.com"
          autocomplete="email"
          :error="errors.email"
          required
          @blur="validateField('email')"
        />

        <div class="field">
          <label class="check-label">
            <input v-model="form.acceptConduct" type="checkbox" @change="validateField('acceptConduct')" />
            <span>
              I have read and agree to the
              <RouterLink to="/code-of-conduct" target="_blank" rel="noopener noreferrer">Code of Conduct</RouterLink>
            </span>
          </label>
          <span v-if="errors.acceptConduct" class="field-error" role="alert">{{ errors.acceptConduct }}</span>
        </div>

        <div v-if="serverError" class="banner banner-danger" role="alert">
          <div>{{ serverError }}</div>
          <div v-if="accountExists" style="margin-top: var(--space-2);">
            <RouterLink to="/login">Log in</RouterLink> &middot;
            <RouterLink to="/forgot-password">Forgot password?</RouterLink>
          </div>
        </div>

        <BaseButton type="submit" :loading="submitting">Continue</BaseButton>
      </form>

      <p class="muted" style="font-size: var(--fs-sm); margin: 0;">
        Already have an account? <RouterLink to="/login">Log in</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  max-width: 460px;
  margin: 0 auto;
}
.check-label {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-weight: 400;
  cursor: pointer;
}
.check-label input {
  width: 20px;
  height: 20px;
  margin-top: 2px;
  flex-shrink: 0;
}
</style>
