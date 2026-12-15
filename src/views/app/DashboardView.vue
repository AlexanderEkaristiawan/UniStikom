<script setup>
import { computed } from 'vue'
import RequestCard from '@/components/domain/RequestCard.vue'
import SessionCard from '@/components/domain/SessionCard.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { useAuthStore } from '@/stores/auth'
import { useNotificationsStore } from '@/stores/notifications'
import { useRequestsStore } from '@/stores/requests'
import { useSessionsStore } from '@/stores/sessions'

const auth = useAuthStore()
const requests = useRequestsStore()
const sessions = useSessionsStore()
const notifications = useNotificationsStore()

const firstName = computed(() => (auth.profile?.fullName || 'Student').split(' ')[0])
const upcomingSessions = computed(() => sessions.upcoming.slice(0, 3))
const pendingIncoming = computed(() =>
  requests.asVolunteer.filter((r) => r.status === 'pending').slice(0, 3)
)
const openRequests = computed(() =>
  requests.asStudent.filter((r) => ['pending', 'accepted', 'scheduled'].includes(r.status)).slice(0, 3)
)
const recentAlerts = computed(() => notifications.items.slice(0, 3))

const needsAvailability = computed(
  () => auth.isVolunteer && (!auth.volunteerProfile?.availability || auth.volunteerProfile.availability.length === 0)
)
const incompleteProfile = computed(
  () => auth.profile && (!auth.profile.programme || !auth.profile.bio)
)
</script>

<template>
  <div class="stack">
    <div class="row-between">
      <div>
        <h1>Welcome back, {{ firstName }}</h1>
        <p class="muted" style="margin: 0;">Here's what's happening with your peer support.</p>
      </div>
      <div class="row">
        <RouterLink to="/requests/new" class="btn btn-primary">Request support</RouterLink>
        <RouterLink to="/sessions" class="btn btn-secondary">My sessions</RouterLink>
        <RouterLink to="/volunteer" class="btn btn-secondary">
          {{ auth.isVolunteer ? 'Manage volunteer profile' : 'Become a volunteer' }}
        </RouterLink>
      </div>
    </div>

    <div v-if="needsAvailability" class="banner banner-warning">
      You are registered as a volunteer, but you haven't set any weekly availability yet.
      <RouterLink to="/volunteer" style="margin-left: 0.35rem;">Add availability</RouterLink>
    </div>

    <div v-if="incompleteProfile" class="banner banner-info">
      Complete your programme and bio so volunteers and students know a bit about you.
      <RouterLink to="/profile" style="margin-left: 0.35rem;">Update profile</RouterLink>
    </div>

    <section class="stack-sm">
      <div class="row-between">
        <h2>Upcoming sessions</h2>
        <RouterLink to="/sessions">View all</RouterLink>
      </div>
      <EmptyState
        v-if="upcomingSessions.length === 0"
        title="No upcoming sessions"
        description="Accepted requests can be scheduled into a session."
      >
        <template #action>
          <RouterLink to="/requests/new" class="btn btn-primary btn-sm">Request support</RouterLink>
        </template>
      </EmptyState>
      <div v-else class="grid-3">
        <SessionCard
          v-for="s in upcomingSessions"
          :key="s.id"
          :session="s"
          :my-uid="auth.firebaseUser?.uid || ''"
        />
      </div>
    </section>

    <section v-if="auth.isVolunteer" class="stack-sm">
      <div class="row-between">
        <h2>Pending incoming requests ({{ requests.pendingIncomingCount }})</h2>
        <RouterLink to="/requests?tab=incoming">View incoming</RouterLink>
      </div>
      <EmptyState
        v-if="pendingIncoming.length === 0"
        title="No pending incoming requests"
        description="New student requests sent to you will appear here."
      />
      <div v-else class="grid-3">
        <RequestCard v-for="r in pendingIncoming" :key="r.id" :request="r" role="volunteer" />
      </div>
    </section>

    <div class="grid-2">
      <section class="stack-sm">
        <div class="row-between">
          <h2>My open requests</h2>
          <RouterLink to="/requests">View all</RouterLink>
        </div>
        <EmptyState
          v-if="openRequests.length === 0"
          title="No open requests"
          description="Need help with coursework or campus life?"
        />
        <div v-else class="stack-sm">
          <RequestCard v-for="r in openRequests" :key="r.id" :request="r" role="student" />
        </div>
      </section>

      <section class="stack-sm">
        <div class="row-between">
          <h2>Recent notifications</h2>
          <RouterLink to="/notifications">View all</RouterLink>
        </div>
        <EmptyState v-if="recentAlerts.length === 0" title="All caught up" description="No recent notifications." />
        <div v-else class="card stack-sm">
          <RouterLink
            v-for="n in recentAlerts"
            :key="n.id"
            :to="n.link || '/notifications'"
            class="notif-row"
            @click="notifications.markRead(n.id)"
          >
            <div class="row-between">
              <strong style="font-size: var(--fs-sm);">{{ n.title }}</strong>
              <span v-if="!n.read" class="badge badge-info">New</span>
            </div>
            <div class="muted" style="font-size: var(--fs-xs);">{{ n.body }}</div>
          </RouterLink>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.notif-row {
  display: block;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: inherit;
  text-decoration: none;
}
.notif-row:hover {
  background: var(--color-surface-alt);
  text-decoration: none;
}
</style>
