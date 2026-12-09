import { onMounted, onUnmounted, watch } from 'vue'

const IDLE_MS = 30 * 60 * 1000
const WARN_MS = 28 * 60 * 1000
const EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart']

export function useIdleLogout({ isAuthenticated, onWarn, onLogout }) {
  let warnTimer = null
  let logoutTimer = null

  function clearTimers() {
    if (warnTimer) clearTimeout(warnTimer)
    if (logoutTimer) clearTimeout(logoutTimer)
    warnTimer = null
    logoutTimer = null
  }

  function resetTimers() {
    clearTimers()
    if (!isAuthenticated.value) return
    warnTimer = setTimeout(() => {
      onWarn?.()
    }, WARN_MS)
    logoutTimer = setTimeout(() => {
      onLogout?.()
    }, IDLE_MS)
  }

  function onActivity() {
    if (isAuthenticated.value) resetTimers()
  }

  watch(isAuthenticated, (authed) => {
    if (authed) resetTimers()
    else clearTimers()
  }, { immediate: true })

  onMounted(() => {
    for (const ev of EVENTS) {
      window.addEventListener(ev, onActivity, { passive: true })
    }
  })

  onUnmounted(() => {
    clearTimers()
    for (const ev of EVENTS) {
      window.removeEventListener(ev, onActivity)
    }
  })
}
