<script setup>
import { SUPPORT_EMAIL } from '@/utils/constants'
</script>

<template>
  <article class="card stack" style="max-width: 760px; margin: 0 auto;">
    <h1>Code of Conduct</h1>
    <p class="muted">All UniStikom members agree to follow these guidelines when giving or receiving peer support:</p>

    <ol class="conduct-list">
      <li>Be respectful and kind; no harassment, discrimination or bullying.</li>
      <li>
        UniStikom is for <strong>non-sensitive</strong> support only (study help, tech help, orientation, activities,
        general guidance). For counselling, medical, legal, financial or emergency matters contact the university's proper services.
      </li>
      <li>
        Volunteers help students <strong>learn</strong> — never complete graded assignments, exams or take-home tests for someone else.
      </li>
      <li>Protect privacy: don't share other people's personal data; don't ask for passwords or sensitive details.</li>
      <li>
        Keep meetings in public or university spaces for face-to-face sessions; use university-approved tools for online sessions.
      </li>
      <li>Be reliable: cancel or reschedule early if you can't attend.</li>
      <li>Give honest, constructive feedback.</li>
      <li>
        Breaches may lead to account deactivation. Report concerns to
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>.
      </li>
    </ol>
  </article>
</template>

<style scoped>
.conduct-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-left: 1.25rem;
  margin: 0;
}
</style>
