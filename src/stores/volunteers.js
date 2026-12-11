import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore'
import { db } from '@/services/firebase'
import { fitsAvailability, isFree } from '@/utils/availability'
import { mapErrorMessage } from '@/utils/validators'
import { useAuthStore } from './auth'
import { useUiStore } from './ui'

export const useVolunteersStore = defineStore('volunteers', () => {
  const categories = ref([])
  const loadingCategories = ref(false)

  async function loadCategories(includeInactive = false) {
    loadingCategories.value = true
    try {
      const q = query(collection(db, 'supportCategories'), orderBy('order', 'asc'))
      const snap = await getDocs(q)
      const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      categories.value = includeInactive ? all : all.filter((c) => c.active !== false)
      return categories.value
    } finally {
      loadingCategories.value = false
    }
  }

  async function saveVolunteerProfile(data) {
    const authStore = useAuthStore()
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) return

    try {
      const batch = writeBatch(db)
      const volRef = doc(db, 'volunteers', uid)
      const userRef = doc(db, 'users', uid)
      const existing = authStore.volunteerProfile

      if (existing) {
        batch.update(volRef, {
          displayName: data.displayName,
          programme: data.programme ?? null,
          bio: data.bio ?? '',
          categories: data.categories,
          skills: data.skills,
          interests: data.interests,
          supportModes: data.supportModes,
          availability: data.availability,
          isActive: data.isActive,
          updatedAt: serverTimestamp()
        })
      } else {
        batch.set(volRef, {
          uid,
          displayName: data.displayName,
          programme: data.programme ?? null,
          bio: data.bio ?? '',
          categories: data.categories,
          skills: data.skills,
          interests: data.interests,
          supportModes: data.supportModes,
          availability: data.availability,
          isActive: data.isActive,
          ratingSum: 0,
          ratingCount: 0,
          ratingAvg: 0,
          completedCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        })
      }

      batch.update(userRef, {
        isVolunteer: true,
        updatedAt: serverTimestamp()
      })

      await batch.commit()
      ui.toast('Volunteer profile saved.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function setActive(isActive) {
    const authStore = useAuthStore()
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) return
    try {
      await updateDoc(doc(db, 'volunteers', uid), {
        isActive: Boolean(isActive),
        updatedAt: serverTimestamp()
      })
      ui.toast(isActive ? 'Now accepting requests.' : 'Volunteer profile paused.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function stopVolunteering() {
    const authStore = useAuthStore()
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) return
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'users', uid), { isVolunteer: false, updatedAt: serverTimestamp() })
      if (authStore.volunteerProfile) {
        batch.update(doc(db, 'volunteers', uid), { isActive: false, updatedAt: serverTimestamp() })
      }
      await batch.commit()
      ui.toast('You have stopped volunteering. Existing requests and sessions remain.', 'info')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function getVolunteer(uid) {
    const snap = await getDoc(doc(db, 'volunteers', uid))
    return snap.exists() ? { id: snap.id, ...snap.data() } : null
  }

  async function getBusySlots(volunteerId, dateStr, excludeSessionId = null) {
    const q = query(
      collection(db, 'busySlots'),
      where('volunteerId', '==', volunteerId),
      where('date', '==', dateStr)
    )
    const snap = await getDocs(q)
    return snap.docs
      .filter((d) => d.id !== excludeSessionId)
      .map((d) => ({ id: d.id, ...d.data() }))
  }

  async function searchVolunteers({
    categoryId,
    supportMode,
    keyword = '',
    availableOnly = true,
    minRating = 0,
    preferredDate,
    preferredStart,
    durationMin
  }) {
    const authStore = useAuthStore()
    const myUid = authStore.firebaseUser?.uid

    const q = query(
      collection(db, 'volunteers'),
      where('isActive', '==', true),
      where('categories', 'array-contains', categoryId),
      limit(50)
    )
    const snap = await getDocs(q)
    const kw = keyword.trim().toLowerCase()

    let list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .filter((v) => v.uid !== myUid)

    if (supportMode) {
      list = list.filter((v) => Array.isArray(v.supportModes) && v.supportModes.includes(supportMode))
    }

    if (kw) {
      list = list.filter((v) => {
        const hay = [...(v.skills || []), ...(v.interests || [])].join(' ').toLowerCase()
        return hay.includes(kw)
      })
    }

    if (minRating > 0) {
      list = list.filter((v) => (v.ratingAvg || 0) >= minRating)
    }

    list = list.map((v) => ({
      ...v,
      fitsTime: fitsAvailability(v.availability || [], preferredDate, preferredStart, durationMin)
    }))

    if (availableOnly) {
      list = list.filter((v) => v.fitsTime)
    }

    const top = list.slice(0, 20)
    if (preferredDate && preferredStart && durationMin) {
      await Promise.all(
        top.map(async (v) => {
          if (!v.fitsTime) {
            v.isSlotFree = false
            return
          }
          const busy = await getBusySlots(v.uid, preferredDate)
          v.isSlotFree = isFree(busy, preferredStart, durationMin)
        })
      )
      if (availableOnly) {
        list = top.filter((v) => v.isSlotFree)
      } else {
        list = top
      }
    }

    list.sort((a, b) => {
      const aAvail = a.fitsTime && a.isSlotFree !== false ? 1 : 0
      const bAvail = b.fitsTime && b.isSlotFree !== false ? 1 : 0
      if (aAvail !== bAvail) return bAvail - aAvail
      if ((b.ratingAvg || 0) !== (a.ratingAvg || 0)) return (b.ratingAvg || 0) - (a.ratingAvg || 0)
      if ((b.completedCount || 0) !== (a.completedCount || 0)) return (b.completedCount || 0) - (a.completedCount || 0)
      return (a.displayName || '').localeCompare(b.displayName || '')
    })

    return list
  }

  return {
    categories,
    loadingCategories,
    loadCategories,
    saveVolunteerProfile,
    setActive,
    stopVolunteering,
    getVolunteer,
    getBusySlots,
    searchVolunteers
  }
})
