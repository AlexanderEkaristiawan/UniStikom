import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { todayWita } from '@/utils/dates'

const KEY = 'unistikom_request_draft'

const defaultDraft = () => ({
  step: 1,
  categoryId: '',
  categoryName: '',
  title: '',
  description: '',
  preferredDate: todayWita(),
  preferredStart: '10:00',
  durationMin: 60,
  supportMode: 'virtual',
  volunteerId: '',
  volunteerName: '',
  volunteerSnapshot: null
})

export const useRequestDraftStore = defineStore('requestDraft', () => {
  const draft = ref(load())

  function load() {
    try {
      const raw = sessionStorage.getItem(KEY)
      return raw ? { ...defaultDraft(), ...JSON.parse(raw) } : defaultDraft()
    } catch {
      return defaultDraft()
    }
  }

  watch(
    draft,
    (val) => {
      try {
        sessionStorage.setItem(KEY, JSON.stringify(val))
      } catch {
        // ignore
      }
    },
    { deep: true }
  )

  function reset() {
    draft.value = defaultDraft()
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      // ignore
    }
  }

  return { draft, reset }
})
