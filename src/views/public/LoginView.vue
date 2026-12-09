<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { useAuthStore } from '@/stores/auth'
import { validateEmail } from '@/utils/validators'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({
  email: '',
  password: ''
})
const errors = reactive({
  email: '',
  password: ''
})
const submitting = ref(false)
const serverError = ref('')

async function handleSubmit() {
  errors.email = validateEmail(form.email)
  errors.password = form.password ? '' : 'Password is required.'
  if (errors.email || errors.password) return

  submitting.value = true
  serverError.value = ''

  try {
    await auth.loginStart({
      email: form.email.trim().toLowerCase(),
      password: form.password
    })
    router.push({
      path: '/login/verify',
      query: route.query.redirect ? { redirect: route.query.redirect } : undefined
    })
  } catch (err) {
    if (err.code === 'ACCOUNT_LOCKED' && err.extra?.retryAfterSec) {
      const mins = Math.ceil(err.extra.retryAfterSec / 60)
      serverError.value = `Too many failed login attempts. Try again in about ${mins} minute(s).`
    } else {
      serverError.value = err.userMessage || 'Invalid email or password.'
    }
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card stack">
      <div>
        <h1>Log in</h1>
        <p class="muted">Enter your email and password. We'll send a 6-digit login code to verify it's you.</p>
      </div>

      <form class="stack" @submit.prevent="handleSubmit">
        <BaseInput
          v-model="form.email"
          label="Email address"
          type="email"
          autocomplete="email"
          :error="errors.email"
          required
        />

        <PasswordInput
          v-model="form.password"
          label="Password"
          autocomplete="current-password"
          :error="errors.password"
          required
        />

        <div class="row-between" style="font-size: var(--fs-sm);">
          <RouterLink to="/forgot-password">Forgot password?</RouterLink>
        </div>

        <div v-if="serverError" class="banner banner-danger" role="alert">
          {{ serverError }}
        </div>

        <BaseButton type="submit" :loading="submitting">Continue</BaseButton>
      </form>

      <p class="muted" style="font-size: var(--fs-sm); margin: 0;">
        New to UniStikom? <RouterLink to="/register">Create an account</RouterLink>
      </p>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  max-width: 440px;
  margin: 0 auto;
}
</style>
