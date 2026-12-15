<script setup>
import BaseButton from './BaseButton.vue'

defineProps({
  message: { type: String, default: 'Something went wrong. Please try again.' }
})
defineEmits(['retry'])
</script>

<template>
  <div class="card error-state" role="alert">
    <p>{{ message }}</p>
    <BaseButton variant="secondary" @click="$emit('retry')">Retry</BaseButton>
  </div>
</template>

<style scoped>
.error-state {
  text-align: center;
  padding: var(--space-6) var(--space-4);
}
</style>
