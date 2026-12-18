<script setup>
import { computed, ref } from 'vue'
import SessionCard from '@/components/domain/SessionCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import { useAuthStore } from '@/stores/auth'
import { useSessionsStore } from '@/stores/sessions'

const auth = useAuthStore()
const sessions = useSessionsStore()

const tab = ref('upcoming')
const roleFilter = ref('all')

const list = computed(() => {
  const base = tab.value === 'upcoming' ? sessions.upcoming : sessions.past
  const uid = auth.firebaseUser?.uid
  if (roleFilter.value === 'student') return base.filter((s) => s.studentId === uid)
  if (roleFilter.value === 'volunteer') return base.filter((s) => s.volunteerId === uid)
  return base
})
</script>

<template>
  <div class="stack">
    <h1>Sessions</h1>

    <div class="tabs">
      <button type="button" class="tab-btn" :class="{ active: tab === 'upcoming' }" @click="tab = 'upcoming'">
        Upcoming ({{ sessions.upcoming.length }})
      </button>
      <button type="button" class="tab-btn" :class="{ active: tab === 'past' }" @click="tab = 'past'">
        Past ({{ sessions.past.length }})
      </button>
    </div>

    <div v-if="auth.isVolunteer" class="row" style="gap: var(--space-2);">
      <button type="button" class="chip" :class="{ active: roleFilter === 'all' }" @click="roleFilter = 'all'">
        All
      </button>
      <button type="button" class="chip" :class="{ active: roleFilter === 'student' }" @click="roleFilter = 'student'">
        As student
      </button>
      <button type="button" class="chip" :class="{ active: roleFilter === 'volunteer' }" @click="roleFilter = 'volunteer'">
        As volunteer
      </button>
    </div>

    <LoadingState v-if="sessions.loading" label="Loading sessions..." />
    <EmptyState
      v-else-if="list.length === 0"
      :title="tab === 'upcoming' ? 'No upcoming sessions' : 'No past sessions'"
      description="Accepted support requests can be scheduled here."
    />
    <div v-else class="stack-sm">
      <SessionCard
        v-for="s in list"
        :key="s.id"
        :session="s"
        :my-uid="auth.firebaseUser?.uid || ''"
      />
      <div
        v-if="sessions.asStudent.length >= sessions.limitCount || sessions.asVolunteer.length >= sessions.limitCount"
        style="text-align: center;"
      >
        <BaseButton variant="secondary" @click="sessions.loadMore()">Load more</BaseButton>
      </div>
    </div>
  </div>
</template>
