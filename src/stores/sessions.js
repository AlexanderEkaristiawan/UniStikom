import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch
} from 'firebase/firestore'
import { db } from '@/services/firebase'
import { notifySafe } from '@/services/notify'
import { addMinutes, fitsAvailability, isFree } from '@/utils/availability'
import { MAX_RESCHEDULES, PAGE_SIZE } from '@/utils/constants'
import { isPastSlot, nowMinutesWita, todayWita } from '@/utils/dates'
import { toMin } from '@/utils/availability'
import { mapErrorMessage } from '@/utils/validators'
import { useAuthStore } from './auth'
import { useUiStore } from './ui'
import { useVolunteersStore } from './volunteers'

export const useSessionsStore = defineStore('sessions', () => {
  const asStudent = ref([])
  const asVolunteer = ref([])
  const limitCount = ref(PAGE_SIZE)
  const loading = ref(false)

  let unsubStudent = null
  let unsubVolunteer = null

  const authStore = useAuthStore()

  const allSessions = computed(() => {
    const map = new Map()
    for (const s of asStudent.value) map.set(s.id, s)
    for (const s of asVolunteer.value) map.set(s.id, s)
    return Array.from(map.values())
  })

  const upcoming = computed(() =>
    allSessions.value
      .filter((s) => s.status === 'scheduled')
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`))
  )

  const past = computed(() =>
    allSessions.value
      .filter((s) => s.status !== 'scheduled')
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`))
  )

  function stopListeners() {
    if (unsubStudent) {
      unsubStudent()
      unsubStudent = null
    }
    if (unsubVolunteer) {
      unsubVolunteer()
      unsubVolunteer = null
    }
    asStudent.value = []
    asVolunteer.value = []
  }

  function subscribe(uid, isVol) {
    if (unsubStudent) unsubStudent()
    loading.value = true
    const q1 = query(
      collection(db, 'sessions'),
      where('studentId', '==', uid),
      orderBy('date', 'desc'),
      limit(limitCount.value)
    )
    unsubStudent = onSnapshot(
      q1,
      (snap) => {
        asStudent.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        loading.value = false
      },
      () => {
        loading.value = false
      }
    )

    if (isVol) {
      if (unsubVolunteer) unsubVolunteer()
      const q2 = query(
        collection(db, 'sessions'),
        where('volunteerId', '==', uid),
        orderBy('date', 'desc'),
        limit(limitCount.value)
      )
      unsubVolunteer = onSnapshot(q2, (snap) => {
        asVolunteer.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      })
    } else if (unsubVolunteer) {
      unsubVolunteer()
      unsubVolunteer = null
      asVolunteer.value = []
    }
  }

  watch(
    () => [authStore.isAuthenticated, authStore.firebaseUser?.uid, authStore.isVolunteer],
    ([authed, uid, isVol]) => {
      if (!authed || !uid) {
        stopListeners()
        return
      }
      subscribe(uid, isVol)
    },
    { immediate: true }
  )

  function loadMore() {
    limitCount.value += PAGE_SIZE
    if (authStore.firebaseUser?.uid) {
      subscribe(authStore.firebaseUser.uid, authStore.isVolunteer)
    }
  }

  async function validateSlotBeforeCommit({ volunteerId, date, startTime, durationMin, excludeSessionId = null }) {
    const volStore = useVolunteersStore()
    if (isPastSlot(date, startTime)) {
      throw new Error('Cannot schedule a session in the past.')
    }
    if (date === todayWita() && toMin(startTime) < nowMinutesWita() + 60) {
      throw new Error('Sessions today must start at least 60 minutes from now.')
    }
    const vol = await volStore.getVolunteer(volunteerId)
    if (!vol || !fitsAvailability(vol.availability || [], date, startTime, durationMin)) {
      throw new Error('Selected time is outside the volunteer availability.')
    }
    const busy = await volStore.getBusySlots(volunteerId, date, excludeSessionId)
    if (!isFree(busy, startTime, durationMin)) {
      throw new Error('That slot was just taken. Please pick another time.')
    }
  }

  async function scheduleSession({ request, date, startTime, durationMin, supportMode, meetingLink = '', location = '' }) {
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) throw new Error('Sign in required.')

    try {
      await validateSlotBeforeCommit({
        volunteerId: request.volunteerId,
        date,
        startTime,
        durationMin
      })

      const endTime = addMinutes(startTime, durationMin)
      const sessionRef = doc(collection(db, 'sessions'))
      const requestRef = doc(db, 'supportRequests', request.id)
      const busyRef = doc(db, 'busySlots', sessionRef.id)

      const batch = writeBatch(db)
      batch.set(sessionRef, {
        requestId: request.id,
        studentId: request.studentId,
        studentName: request.studentName,
        volunteerId: request.volunteerId,
        volunteerName: request.volunteerName,
        categoryName: request.categoryName,
        date,
        startTime,
        endTime,
        durationMin: Number(durationMin),
        supportMode,
        meetingLink: supportMode === 'virtual' ? meetingLink.trim() : '',
        location: supportMode === 'f2f' ? location.trim() : '',
        status: 'scheduled',
        rescheduleCount: 0,
        hasFeedback: false,
        createdBy: uid,
        lastChangedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      batch.update(requestRef, {
        status: 'scheduled',
        sessionId: sessionRef.id,
        updatedAt: serverTimestamp()
      })
      batch.set(busyRef, {
        volunteerId: request.volunteerId,
        date,
        startTime,
        endTime,
        updatedAt: serverTimestamp()
      })

      await batch.commit()
      notifySafe('session_scheduled', sessionRef.id)
      ui.toast('Session scheduled.', 'success')
      return sessionRef.id
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function rescheduleSession({ session, date, startTime, durationMin, supportMode, meetingLink = '', location = '' }) {
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) throw new Error('Sign in required.')

    if ((session.rescheduleCount || 0) >= MAX_RESCHEDULES) {
      const msg = 'Maximum of 3 reschedules reached for this session.'
      ui.toast(msg, 'error')
      throw new Error(msg)
    }

    try {
      await validateSlotBeforeCommit({
        volunteerId: session.volunteerId,
        date,
        startTime,
        durationMin,
        excludeSessionId: session.id
      })

      const endTime = addMinutes(startTime, durationMin)
      const batch = writeBatch(db)
      batch.update(doc(db, 'sessions', session.id), {
        date,
        startTime,
        endTime,
        durationMin: Number(durationMin),
        supportMode,
        meetingLink: supportMode === 'virtual' ? meetingLink.trim() : '',
        location: supportMode === 'f2f' ? location.trim() : '',
        rescheduleCount: (session.rescheduleCount || 0) + 1,
        lastChangedBy: uid,
        updatedAt: serverTimestamp()
      })
      batch.update(doc(db, 'busySlots', session.id), {
        volunteerId: session.volunteerId,
        date,
        startTime,
        endTime,
        updatedAt: serverTimestamp()
      })

      await batch.commit()
      notifySafe('session_rescheduled', session.id)
      ui.toast('Session rescheduled.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function cancelSession(session, cancelReason = '') {
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    if (!uid) return

    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'sessions', session.id), {
        status: 'cancelled',
        cancelledBy: uid,
        cancelReason: cancelReason.trim(),
        updatedAt: serverTimestamp()
      })
      batch.update(doc(db, 'supportRequests', session.requestId), {
        status: 'accepted',
        sessionId: null,
        updatedAt: serverTimestamp()
      })
      batch.delete(doc(db, 'busySlots', session.id))

      await batch.commit()
      notifySafe('session_cancelled', session.id)
      ui.toast('Session cancelled. The request is open to reschedule.', 'info')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function completeSession(session) {
    const ui = useUiStore()
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'sessions', session.id), {
        status: 'completed',
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      batch.update(doc(db, 'supportRequests', session.requestId), {
        status: 'completed',
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })

      await batch.commit()
      notifySafe('session_completed', session.id)
      ui.toast('Session marked as completed.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function submitFeedback({ session, rating, comment = '' }) {
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    const studentName = authStore.profile?.fullName
    if (!uid || !studentName) return

    try {
      const batch = writeBatch(db)
      batch.set(doc(db, 'feedback', session.id), {
        sessionId: session.id,
        studentId: uid,
        studentName,
        volunteerId: session.volunteerId,
        rating: Number(rating),
        comment: comment.trim(),
        createdAt: serverTimestamp()
      })
      batch.update(doc(db, 'sessions', session.id), {
        hasFeedback: true,
        updatedAt: serverTimestamp()
      })

      await batch.commit()
      notifySafe('feedback_submitted', session.id)
      ui.toast('Thank you for your feedback!', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  function watchSession(id, callback) {
    return onSnapshot(doc(db, 'sessions', id), (snap) => {
      callback(snap.exists() ? { id: snap.id, ...snap.data() } : null)
    })
  }

  async function getFeedback(sessionId) {
    const snap = await getDoc(doc(db, 'feedback', sessionId))
    return snap.exists() ? { id: snap.id, ...snap.data() } : null
  }

  return {
    asStudent,
    asVolunteer,
    allSessions,
    upcoming,
    past,
    loading,
    limitCount,
    loadMore,
    scheduleSession,
    rescheduleSession,
    cancelSession,
    completeSession,
    submitFeedback,
    watchSession,
    getFeedback
  }
})
