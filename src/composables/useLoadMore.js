import { ref } from 'vue'
import { PAGE_SIZE } from '@/utils/constants'

export function useLoadMore(pageSize = PAGE_SIZE) {
  const limitCount = ref(pageSize)
  const hasMore = ref(false)

  function updateHasMore(fetchedCount) {
    hasMore.value = fetchedCount >= limitCount.value
  }

  function loadMore() {
    limitCount.value += pageSize
  }

  function resetLimit() {
    limitCount.value = pageSize
    hasMore.value = false
  }

  return { limitCount, hasMore, updateHasMore, loadMore, resetLimit }
}
