import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore'
import { db } from '@/services/firebase'
import { PAGE_SIZE } from '@/utils/constants'
import { useAuthStore } from './auth'

export const useNotificationsStore = defineStore('notifications', () => {
  const items = ref([])
  const limitCount = ref(PAGE_SIZE)
  const loading = ref(false)

  let unsub = null
  const authStore = useAuthStore()

  const unreadCount = computed(() => items.value.filter((n) => !n.read).length)
  const hasMore = computed(() => items.value.length >= limitCount.value)

  function stop() {
    if (unsub) {
      unsub()
      unsub = null
    }
    items.value = []
  }

  function subscribe(uid) {
    if (unsub) unsub()
    loading.value = true
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(limitCount.value)
    )
    unsub = onSnapshot(
      q,
      (snap) => {
        items.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        loading.value = false
      },
      () => {
        loading.value = false
      }
    )
  }

  watch(
    () => [authStore.isAuthenticated, authStore.firebaseUser?.uid],
    ([authed, uid]) => {
      if (!authed || !uid) {
        stop()
        return
      }
      subscribe(uid)
    },
    { immediate: true }
  )

  function loadMore() {
    limitCount.value += PAGE_SIZE
    if (authStore.firebaseUser?.uid) subscribe(authStore.firebaseUser.uid)
  }

  async function markRead(id) {
    const item = items.value.find((n) => n.id === id)
    if (!item || item.read) return
    await updateDoc(doc(db, 'notifications', id), { read: true })
  }

  async function markAllRead() {
    const unread = items.value.filter((n) => !n.read)
    if (unread.length === 0) return
    const batch = writeBatch(db)
    for (const n of unread) {
      batch.update(doc(db, 'notifications', n.id), { read: true })
    }
    await batch.commit()
  }

  return {
    items,
    unreadCount,
    hasMore,
    loading,
    loadMore,
    markRead,
    markAllRead
  }
})
