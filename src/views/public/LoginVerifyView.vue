<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import OtpInput from '@/components/ui/OtpInput.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'

const auth = useAuthStore()
const ui = useUiStore()
const router = useRouter()
const route = useRoute()

const code = ref('')
const codeError = ref('')
const serverError = ref('')
const submitting = ref(false)
const resending = ref(false)

const expiry = useCountdown(0)
const resendCooldown = useCountdown(0)
const challenge = computed(() => auth.pendingChallenge)

onMounted(() => {
  if (!challenge.value) {
    router.replace('/login')
    return
  }
  const expSec = Math.max(0, Math.floor((challenge.value.expiresAt - Date.now()) / 1000))
  const resSec = Math.max(0, Math.floor((challenge.value.resendAvailableAt - Date.now()) / 1000))
  expiry.start(expSec)
  resendCooldown.start(resSec)
})

async function handleVerify() {
  if (!/^\d{6}$/.test(code.value)) {
    codeError.value = 'Enter the 6-digit code.'
    return
  }
  codeError.value = ''
  serverError.value = ''
  submitting.value = true

  try {
    const claims = await auth.loginVerify(code.value)
    ui.toast('Signed in successfully.', 'success')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    if (redirect && redirect.startsWith('/')) {
      router.replace(redirect)
    } else if (claims?.admin) {
      router.replace('/admin')
    } else {
      router.replace('/dashboard')
    }
  } catch (err) {
    serverError.value = err.userMessage || 'Verification failed.'
    if (err.code === 'TOO_MANY_ATTEMPTS' || err.code === 'NOT_FOUND') {
      auth.setPendingChallenge(null)
    }
  } finally {
    submitting.value = false
  }
}

async function handleResend() {
  resending.value = true
  serverError.value = ''
  try {
    const res = await auth.loginResend()
    expiry.start(res.expiresInSec)
    resendCooldown.start(res.resendAfterSec)
    ui.toast(`New login code sent to ${res.maskedEmail}`, 'info')
  } catch (err) {
    serverError.value = err.userMessage || 'Could not resend code.'
    if (err.extra?.retryAfterSec) resendCooldown.start(err.extra.retryAfterSec)
  } finally {
    resending.value = false
  }
}

function useDifferentAccount() {
  auth.setPendingChallenge(null)
  router.push('/login')
}
</script>

<template>
  <div class="auth-wrap">
    <div class="card stack">
      <div>
        <h1>Enter login code</h1>
        <p class="muted">
          Enter the 6-digit code we emailed to <strong>{{ challenge?.maskedEmail }}</strong>.
        </p>
      </div>

      <div class="banner banner-info" style="font-size: var(--fs-sm);">
        Code expires in <strong>{{ expiry.formatted }}</strong>
      </div>

      <form class="stack" @submit.prevent="handleVerify">
        <OtpInput v-model="code" :error="codeError" :disabled="submitting" @complete="handleVerify" />

        <div v-if="serverError" class="banner banner-danger" role="alert">
          {{ serverError }}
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
          <BaseButton type="submit" :loading="submitting">Verify &amp; sign in</BaseButton>
        </div>
      </form>

      <button type="button" class="btn btn-ghost btn-sm" style="align-self: flex-start;" @click="useDifferentAccount">
        Use a different account
      </button>
    </div>
  </div>
</template>

<style scoped>
.auth-wrap {
  max-width: 440px;
  margin: 0 auto;
}
</style>
