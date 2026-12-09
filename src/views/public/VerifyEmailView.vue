<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import OtpInput from '@/components/ui/OtpInput.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { validateEmail, validatePassword } from '@/utils/validators'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const ui = useUiStore()

const emailFromQuery = String(route.query.email || '').trim().toLowerCase()
const maskedFromQuery = String(route.query.masked || '')

const form = reactive({
  email: emailFromQuery,
  code: '',
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  email: '',
  code: '',
  password: '',
  confirmPassword: ''
})

const expiry = useCountdown(600)
const resendCooldown = useCountdown(emailFromQuery ? 60 : 0)
const submitting = ref(false)
const resending = ref(false)
const serverError = ref('')
const tooManyAttempts = ref(false)

onMounted(() => {
  expiry.start(600)
  if (emailFromQuery) resendCooldown.start(60)
})

function validateAll() {
  errors.email = validateEmail(form.email)
  errors.code = /^\d{6}$/.test(form.code) ? '' : 'Enter the 6-digit verification code.'
  errors.password = validatePassword(form.password)
  errors.confirmPassword = form.confirmPassword === form.password ? '' : 'Passwords do not match.'
  return !errors.email && !errors.code && !errors.password && !errors.confirmPassword
}

async function handleVerify() {
  if (!validateAll()) return
  submitting.value = true
  serverError.value = ''
  tooManyAttempts.value = false

  try {
    await auth.registerVerify({
      email: form.email.trim().toLowerCase(),
      code: form.code,
      password: form.password
    })
    ui.toast('Account activated!', 'success')
    router.push('/dashboard')
  } catch (err) {
    serverError.value = err.userMessage || 'Verification failed.'
    if (err.code === 'TOO_MANY_ATTEMPTS') {
      tooManyAttempts.value = true
    }
  } finally {
    submitting.value = false
  }
}

async function handleResend() {
  errors.email = validateEmail(form.email)
  if (errors.email) return
  resending.value = true
  serverError.value = ''
  try {
    const res = await auth.registerResend(form.email.trim().toLowerCase())
    expiry.start(res.expiresInSec)
    resendCooldown.start(res.resendAfterSec)
    ui.toast(`New code sent to ${res.maskedEmail}`, 'info')
  } catch (err) {
    serverError.value = err.userMessage || 'Could not resend code.'
    if (err.extra?.retryAfterSec) resendCooldown.start(err.extra.retryAfterSec)
  } finally {
    resending.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card stack">
      <div>
        <h1>Verify your email</h1>
        <p v-if="maskedFromQuery" class="muted">We sent a 6-digit code to <strong>{{ maskedFromQuery }}</strong>.</p>
        <p v-else class="muted">Enter the 6-digit code from your email and choose a password.</p>
      </div>

      <div class="banner banner-info" style="font-size: var(--fs-sm);">
        Code expires in <strong>{{ expiry.formatted }}</strong>
      </div>

      <form class="stack" @submit.prevent="handleVerify">
        <BaseInput
          v-model="form.email"
          label="Email address"
          type="email"
          :readonly="Boolean(emailFromQuery)"
          :error="errors.email"
          required
        />

        <div class="field">
          <label>6-digit verification code *</label>
          <OtpInput v-model="form.code" :error="errors.code" />
        </div>

        <PasswordInput
          v-model="form.password"
          label="New password"
          autocomplete="new-password"
          hint="At least 8 characters, with 1 uppercase, 1 lowercase, and 1 number."
          :error="errors.password"
          required
        />

        <PasswordInput
          v-model="form.confirmPassword"
          label="Confirm password"
          autocomplete="new-password"
          :error="errors.confirmPassword"
          required
        />

        <div v-if="serverError" class="banner banner-danger" role="alert">
          <div>{{ serverError }}</div>
          <div v-if="tooManyAttempts" style="margin-top: var(--space-2);">
            <RouterLink to="/register">Back to Register</RouterLink>
          </div>
        </div>

        <div class="row-between">
          <BaseButton
            type="button"
            variant="secondary"
            :loading="resending"
            :disabled="resendCooldown.remaining.value > 0"
            @click="handleResend"
          >
            {{ resendCooldown.remaining.value > 0 ? `Resend in ${resendCooldown.remaining.value}s` : 'Resend code' }}
          </BaseButton>
          <BaseButton type="submit" :loading="submitting">Activate account</BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  max-width: 460px;
  margin: 0 auto;
}
</style>
