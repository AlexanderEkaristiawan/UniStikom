import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCustomToken,
  signOut
} from 'firebase/auth'
import { doc, onSnapshot, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db } from '@/services/firebase'
import { callFunction } from '@/services/api'
import { mapErrorMessage } from '@/utils/validators'
import { useUiStore } from './ui'

const CHALLENGE_KEY = 'unistikom_login_challenge'

export const useAuthStore = defineStore('auth', () => {
  const ready = ref(false)
  const firebaseUser = ref(null)
  const claims = ref({})
  const profile = ref(null)
  const volunteerProfile = ref(null)
  const pendingChallenge = ref(loadChallenge())

  let unsubUser = null
  let unsubVol = null
  let initPromise = null

  const isAuthenticated = computed(() => Boolean(firebaseUser.value && claims.value?.mfa === true))
  const isAdmin = computed(() => Boolean(isAuthenticated.value && claims.value?.admin === true))
  const isVolunteer = computed(() => Boolean(isAuthenticated.value && profile.value?.isVolunteer === true))

  function loadChallenge() {
    try {
      const raw = sessionStorage.getItem(CHALLENGE_KEY)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  function setPendingChallenge(data) {
    pendingChallenge.value = data
    if (data) {
      sessionStorage.setItem(CHALLENGE_KEY, JSON.stringify(data))
    } else {
      sessionStorage.removeItem(CHALLENGE_KEY)
    }
  }

  function stopListeners() {
    if (unsubUser) {
      unsubUser()
      unsubUser = null
    }
    if (unsubVol) {
      unsubVol()
      unsubVol = null
    }
  }

  function startListeners(uid) {
    stopListeners()
    unsubUser = onSnapshot(doc(db, 'users', uid), (snap) => {
      profile.value = snap.exists() ? { id: snap.id, ...snap.data() } : null
    })
    unsubVol = onSnapshot(doc(db, 'volunteers', uid), (snap) => {
      volunteerProfile.value = snap.exists() ? { id: snap.id, ...snap.data() } : null
    })
  }

  function init() {
    if (initPromise) return initPromise
    initPromise = new Promise((resolve) => {
      onAuthStateChanged(auth, async (user) => {
        if (!user) {
          stopListeners()
          firebaseUser.value = null
          claims.value = {}
          profile.value = null
          volunteerProfile.value = null
          ready.value = true
          resolve()
          return
        }

        try {
          const tokenRes = await user.getIdTokenResult()
          if (tokenRes.claims?.mfa !== true) {
            await signOut(auth)
            return
          }
          firebaseUser.value = user
          claims.value = tokenRes.claims
          startListeners(user.uid)
        } catch {
          await signOut(auth)
        } finally {
          ready.value = true
          resolve()
        }
      })
    })
    return initPromise
  }

  async function registerStart(payload) {
    return callFunction('auth-register-start', payload)
  }

  async function registerResend(email) {
    return callFunction('auth-register-resend', { email })
  }

  async function registerVerify(payload) {
    const res = await callFunction('auth-register-verify', payload)
    await signInWithCustomToken(auth, res.customToken)
    const tokenRes = await auth.currentUser.getIdTokenResult(true)
    firebaseUser.value = auth.currentUser
    claims.value = tokenRes.claims
    startListeners(auth.currentUser.uid)
    return res
  }

  async function loginStart(payload) {
    const res = await callFunction('auth-login-start', payload)
    setPendingChallenge({
      challengeId: res.challengeId,
      maskedEmail: res.maskedEmail,
      expiresAt: Date.now() + res.expiresInSec * 1000,
      resendAvailableAt: Date.now() + res.resendAfterSec * 1000
    })
    return res
  }

  async function loginResend() {
    if (!pendingChallenge.value?.challengeId) {
      throw new Error('No active login session.')
    }
    const res = await callFunction('auth-login-resend', {
      challengeId: pendingChallenge.value.challengeId
    })
    setPendingChallenge({
      challengeId: res.challengeId,
      maskedEmail: res.maskedEmail,
      expiresAt: Date.now() + res.expiresInSec * 1000,
      resendAvailableAt: Date.now() + res.resendAfterSec * 1000
    })
    return res
  }

  async function loginVerify(code) {
    if (!pendingChallenge.value?.challengeId) {
      throw new Error('No active login session.')
    }
    const res = await callFunction('auth-login-verify', {
      challengeId: pendingChallenge.value.challengeId,
      code
    })
    setPendingChallenge(null)
    await signInWithCustomToken(auth, res.customToken)
    const tokenRes = await auth.currentUser.getIdTokenResult(true)
    firebaseUser.value = auth.currentUser
    claims.value = tokenRes.claims
    startListeners(auth.currentUser.uid)
    return tokenRes.claims
  }

  async function sendPasswordReset(email) {
    await sendPasswordResetEmail(auth, email.trim().toLowerCase())
  }

  async function updateProfile(partial) {
    const ui = useUiStore()
    if (!firebaseUser.value) return
    try {
      await updateDoc(doc(db, 'users', firebaseUser.value.uid), {
        ...partial,
        updatedAt: serverTimestamp()
      })
      if (volunteerProfile.value) {
        const volSync = {}
        if (partial.fullName !== undefined) volSync.displayName = partial.fullName
        if (partial.programme !== undefined) volSync.programme = partial.programme
        if (partial.bio !== undefined) volSync.bio = partial.bio
        if (Object.keys(volSync).length > 0) {
          volSync.updatedAt = serverTimestamp()
          await updateDoc(doc(db, 'volunteers', firebaseUser.value.uid), volSync)
        }
      }
      ui.toast('Profile saved.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function logout() {
    stopListeners()
    setPendingChallenge(null)
    try {
      sessionStorage.removeItem('unistikom_request_draft')
    } catch {
      // ignore
    }
    await signOut(auth)
    firebaseUser.value = null
    claims.value = {}
    profile.value = null
    volunteerProfile.value = null
  }

  return {
    ready,
    firebaseUser,
    claims,
    profile,
    volunteerProfile,
    pendingChallenge,
    isAuthenticated,
    isAdmin,
    isVolunteer,
    init,
    setPendingChallenge,
    registerStart,
    registerResend,
    registerVerify,
    loginStart,
    loginResend,
    loginVerify,
    sendPasswordReset,
    updateProfile,
    logout
  }
})
