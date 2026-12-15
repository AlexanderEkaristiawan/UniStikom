import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
  addDoc,
  collection,
  doc,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where
} from 'firebase/firestore'
import { db } from '@/services/firebase'
import { notifySafe } from '@/services/notify'
import { MAX_OPEN_REQUESTS, PAGE_SIZE } from '@/utils/constants'
import { mapErrorMessage } from '@/utils/validators'
import { useAuthStore } from './auth'
import { useUiStore } from './ui'

export const useRequestsStore = defineStore('requests', () => {
  const asStudent = ref([])
  const asVolunteer = ref([])
  const studentLimit = ref(PAGE_SIZE)
  const volunteerLimit = ref(PAGE_SIZE)
  const loadingStudent = ref(false)
  const loadingVolunteer = ref(false)

  let unsubStudent = null
  let unsubVolunteer = null

  const authStore = useAuthStore()

  const pendingIncomingCount = computed(
    () => asVolunteer.value.filter((r) => r.status === 'pending').length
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

  function subscribeStudent(uid) {
    if (unsubStudent) unsubStudent()
    loadingStudent.value = true
    const q = query(
      collection(db, 'supportRequests'),
      where('studentId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(studentLimit.value)
    )
    unsubStudent = onSnapshot(
      q,
      (snap) => {
        asStudent.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        loadingStudent.value = false
      },
      () => {
        loadingStudent.value = false
      }
    )
  }

  function subscribeVolunteer(uid) {
    if (unsubVolunteer) unsubVolunteer()
    loadingVolunteer.value = true
    const q = query(
      collection(db, 'supportRequests'),
      where('volunteerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(volunteerLimit.value)
    )
    unsubVolunteer = onSnapshot(
      q,
      (snap) => {
        asVolunteer.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        loadingVolunteer.value = false
      },
      () => {
        loadingVolunteer.value = false
      }
    )
  }

  watch(
    () => [authStore.isAuthenticated, authStore.firebaseUser?.uid, authStore.isVolunteer],
    ([authed, uid, isVol]) => {
      if (!authed || !uid) {
        stopListeners()
        return
      }
      subscribeStudent(uid)
      if (isVol) subscribeVolunteer(uid)
      else if (unsubVolunteer) {
        unsubVolunteer()
        unsubVolunteer = null
        asVolunteer.value = []
      }
    },
    { immediate: true }
  )

  function loadMoreStudent() {
    studentLimit.value += PAGE_SIZE
    if (authStore.firebaseUser?.uid) subscribeStudent(authStore.firebaseUser.uid)
  }

  function loadMoreVolunteer() {
    volunteerLimit.value += PAGE_SIZE
    if (authStore.firebaseUser?.uid && authStore.isVolunteer) {
      subscribeVolunteer(authStore.firebaseUser.uid)
    }
  }

  async function countOpenRequests() {
    const uid = authStore.firebaseUser?.uid
    if (!uid) return 0
    const open = asStudent.value.filter((r) => ['pending', 'accepted', 'scheduled'].includes(r.status))
    if (asStudent.value.length < studentLimit.value) return open.length
    const q = query(
      collection(db, 'supportRequests'),
      where('studentId', '==', uid)
    )
    const snap = await getCountFromServer(q)
    return Math.min(snap.data().count, open.length)
  }

  async function createRequest(payload) {
    const ui = useUiStore()
    const uid = authStore.firebaseUser?.uid
    const studentName = authStore.profile?.fullName
    if (!uid || !studentName) throw new Error('Sign in required.')

    const openCount = asStudent.value.filter((r) => ['pending', 'accepted', 'scheduled'].includes(r.status)).length
    if (openCount >= MAX_OPEN_REQUESTS) {
      const msg = `You already have ${MAX_OPEN_REQUESTS} open requests. Complete or cancel one before creating another.`
      ui.toast(msg, 'error')
      throw new Error(msg)
    }

    try {
      const refDoc = await addDoc(collection(db, 'supportRequests'), {
        studentId: uid,
        studentName,
        volunteerId: payload.volunteerId,
        volunteerName: payload.volunteerName,
        categoryId: payload.categoryId,
        categoryName: payload.categoryName,
        title: payload.title.trim(),
        description: payload.description.trim(),
        preferredDate: payload.preferredDate,
        preferredStart: payload.preferredStart,
        durationMin: Number(payload.durationMin),
        supportMode: payload.supportMode,
        status: 'pending',
        sessionId: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      notifySafe('request_created', refDoc.id)
      ui.toast('Support request submitted.', 'success')
      return refDoc.id
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function respond(id, status, responseNote = '') {
    const ui = useUiStore()
    try {
      await updateDoc(doc(db, 'supportRequests', id), {
        status,
        responseNote: responseNote.trim(),
        respondedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      })
      notifySafe(status === 'accepted' ? 'request_accepted' : 'request_rejected', id)
      ui.toast(status === 'accepted' ? 'Request accepted.' : 'Request declined.', 'success')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  async function cancelRequest(id, cancelReason = '') {
    const ui = useUiStore()
    try {
      await updateDoc(doc(db, 'supportRequests', id), {
        status: 'cancelled',
        cancelReason: cancelReason.trim(),
        updatedAt: serverTimestamp()
      })
      notifySafe('request_cancelled', id)
      ui.toast('Request cancelled.', 'info')
    } catch (err) {
      ui.toast(mapErrorMessage(err), 'error')
      throw err
    }
  }

  function watchRequest(id, callback) {
    return onSnapshot(doc(db, 'supportRequests', id), (snap) => {
      callback(snap.exists() ? { id: snap.id, ...snap.data() } : null)
    })
  }

  return {
    asStudent,
    asVolunteer,
    studentLimit,
    volunteerLimit,
    loadingStudent,
    loadingVolunteer,
    pendingIncomingCount,
    loadMoreStudent,
    loadMoreVolunteer,
    countOpenRequests,
    createRequest,
    respond,
    cancelRequest,
    watchRequest
  }
})
