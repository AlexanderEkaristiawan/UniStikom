<script setup>
import { ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import { useAuthStore } from '@/stores/auth'
import { validateEmail } from '@/utils/validators'

const auth = useAuthStore()
const email = ref('')
const emailError = ref('')
const submitting = ref(false)
const sent = ref(false)

async function handleSubmit() {
  emailError.value = validateEmail(email.value)
  if (emailError.value) return
  submitting.value = true
  try {
    await auth.sendPasswordReset(email.value)
  } catch {
    // Always show neutral confirmation
  } finally {
    submitting.value = false
    sent.value = true
  }
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card stack">
      <div>
        <h1>Forgot password</h1>
        <p class="muted">Enter your email address and we'll send a password reset link if an account exists.</p>
      </div>

      <div v-if="sent" class="banner banner-info" role="status">
        If that email is registered, a reset link has been sent. You will still need your 6-digit email code when logging in.
      </div>

      <form class="stack" @submit.prevent="handleSubmit">
        <BaseInput v-model="email" label="Email address" type="email" autocomplete="email" :error="emailError" required />
        <BaseButton type="submit" :loading="submitting">Send reset link</BaseButton>
      </form>

      <RouterLink to="/login" style="font-size: var(--fs-sm);">Back to Log in</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  max-width: 440px;
  margin: 0 auto;
}
</style>
