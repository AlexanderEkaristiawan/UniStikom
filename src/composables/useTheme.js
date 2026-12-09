import { computed, ref } from 'vue'

const STORAGE_KEY = 'unistikom_theme'
const theme = ref(localStorage.getItem(STORAGE_KEY) || 'system')

function applyTheme(mode) {
  const root = document.documentElement
  if (mode === 'light' || mode === 'dark') {
    root.setAttribute('data-theme', mode)
  } else {
    root.removeAttribute('data-theme')
  }
}

applyTheme(theme.value)

export function useTheme() {
  function setTheme(mode) {
    theme.value = mode
    if (mode === 'system') {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, mode)
    }
    applyTheme(mode)
  }

  function cycleTheme() {
    const order = ['system', 'light', 'dark']
    const next = order[(order.indexOf(theme.value) + 1) % order.length]
    setTheme(next)
  }

  const themeLabel = computed(() => {
    if (theme.value === 'light') return 'Light'
    if (theme.value === 'dark') return 'Dark'
    return 'System'
  })

  return { theme, themeLabel, setTheme, cycleTheme }
}
