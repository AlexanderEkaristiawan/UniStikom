<template>
  <nav aria-label="Admin navigation" class="admin-nav">
    <RouterLink to="/admin" exact-active-class="active">Overview</RouterLink>
    <RouterLink to="/admin/users" active-class="active">Users</RouterLink>
    <RouterLink to="/admin/categories" active-class="active">Categories</RouterLink>
    <RouterLink to="/admin/requests" active-class="active">Requests</RouterLink>
    <RouterLink to="/admin/sessions" active-class="active">Sessions</RouterLink>
  </nav>
</template>

<style scoped>
.admin-nav {
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  padding-bottom: var(--space-2);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}
.admin-nav a {
  min-height: 38px;
  display: inline-flex;
  align-items: center;
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
  font-weight: 600;
  white-space: nowrap;
}
.admin-nav a.active {
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  text-decoration: none;
}
</style>
