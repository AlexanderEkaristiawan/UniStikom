import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useUiStore } from '@/stores/ui'
import { APP_NAME } from '@/utils/constants'

const routes = [
  { path: '/', name: 'landing', component: () => import('@/views/public/LandingView.vue'), meta: { title: 'Peer Support Platform' } },
  { path: '/register', name: 'register', component: () => import('@/views/public/RegisterView.vue'), meta: { guest: true, title: 'Create Account' } },
  { path: '/verify-email', name: 'verify-email', component: () => import('@/views/public/VerifyEmailView.vue'), meta: { guest: true, title: 'Verify Email' } },
  { path: '/login', name: 'login', component: () => import('@/views/public/LoginView.vue'), meta: { guest: true, title: 'Log In' } },
  { path: '/login/verify', name: 'login-verify', component: () => import('@/views/public/LoginVerifyView.vue'), meta: { guest: true, requiresChallenge: true, title: 'Verify Login' } },
  { path: '/forgot-password', name: 'forgot', component: () => import('@/views/public/ForgotPasswordView.vue'), meta: { guest: true, title: 'Forgot Password' } },
  { path: '/code-of-conduct', name: 'conduct', component: () => import('@/views/public/CodeOfConductView.vue'), meta: { title: 'Code of Conduct' } },

  { path: '/dashboard', name: 'dashboard', component: () => import('@/views/app/DashboardView.vue'), meta: { auth: true, title: 'Dashboard' } },
  { path: '/profile', name: 'profile', component: () => import('@/views/app/ProfileView.vue'), meta: { auth: true, title: 'My Profile' } },
  { path: '/volunteer', name: 'volunteer', component: () => import('@/views/app/VolunteerProfileView.vue'), meta: { auth: true, title: 'Volunteer Profile' } },
  { path: '/requests/new', name: 'request-new', component: () => import('@/views/app/NewRequestView.vue'), meta: { auth: true, title: 'New Support Request' } },
  { path: '/requests', name: 'requests', component: () => import('@/views/app/RequestsView.vue'), meta: { auth: true, title: 'Requests' } },
  { path: '/requests/:id', name: 'request-detail', component: () => import('@/views/app/RequestDetailView.vue'), meta: { auth: true, title: 'Request Details' } },
  { path: '/notifications', name: 'notifications', component: () => import('@/views/app/NotificationsView.vue'), meta: { auth: true, title: 'Notifications' } },

  { path: '/admin', name: 'admin', component: () => import('@/views/admin/AdminDashboardView.vue'), meta: { auth: true, admin: true, title: 'Admin Overview' } },
  { path: '/admin/users', name: 'admin-users', component: () => import('@/views/admin/AdminUsersView.vue'), meta: { auth: true, admin: true, title: 'Manage Users' } },
  { path: '/admin/categories', name: 'admin-categories', component: () => import('@/views/admin/AdminCategoriesView.vue'), meta: { auth: true, admin: true, title: 'Manage Categories' } },
  { path: '/admin/requests', name: 'admin-requests', component: () => import('@/views/admin/AdminRequestsView.vue'), meta: { auth: true, admin: true, title: 'All Requests' } },
  { path: '/admin/sessions', name: 'admin-sessions', component: () => import('@/views/admin/AdminSessionsView.vue'), meta: { auth: true, admin: true, title: 'All Sessions' } },

  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/public/NotFoundView.vue'), meta: { title: 'Page Not Found' } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  const ui = useUiStore()
  await auth.init()

  if (to.meta.auth && !auth.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guest && auth.isAuthenticated) {
    return '/dashboard'
  }
  if (to.meta.requiresChallenge && !auth.pendingChallenge?.challengeId) {
    return '/login'
  }
  if (to.meta.admin && !auth.isAdmin) {
    ui.toast('Admin access required.', 'error')
    return '/dashboard'
  }
  return true
})

router.afterEach(async (to) => {
  document.title = to.meta.title ? `${to.meta.title} — ${APP_NAME}` : APP_NAME
  await nextTick()
  const h1 = document.querySelector('h1')
  if (h1) {
    h1.setAttribute('tabindex', '-1')
    h1.focus({ preventScroll: true })
  }
})

export default router
