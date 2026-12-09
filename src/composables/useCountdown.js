import { computed, onUnmounted, ref } from 'vue'

export function useCountdown(initialSeconds = 0) {
  const remaining = ref(Math.max(0, Number(initialSeconds) || 0))
  let timer = null

  function stop() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  function start(seconds) {
    stop()
    remaining.value = Math.max(0, Math.floor(Number(seconds) || 0))
    if (remaining.value <= 0) return
    timer = setInterval(() => {
      if (remaining.value > 0) {
        remaining.value -= 1
      } else {
        stop()
      }
    }, 1000)
  }

  const formatted = computed(() => {
    const m = Math.floor(remaining.value / 60)
    const s = remaining.value % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  })

  onUnmounted(stop)

  return { remaining, formatted, start, stop }
}
