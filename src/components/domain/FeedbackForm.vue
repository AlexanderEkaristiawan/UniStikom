<script setup>
import { ref } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import StarRating from '@/components/ui/StarRating.vue'

const props = defineProps({
  loading: { type: Boolean, default: false }
})

const emit = defineEmits(['submit'])

const rating = ref(0)
const comment = ref('')
const error = ref('')

function handleSubmit() {
  if (rating.value < 1 || rating.value > 5) {
    error.value = 'Please choose a star rating (1–5).'
    return
  }
  error.value = ''
  emit('submit', { rating: rating.value, comment: comment.value.trim() })
}
</script>

<template>
  <form class="stack" @submit.prevent="handleSubmit">
    <div class="field">
      <label>Your rating *</label>
      <StarRating v-model="rating" />
      <span v-if="error" class="field-error" role="alert">{{ error }}</span>
    </div>

    <BaseTextarea
      v-model="comment"
      label="Comment (optional)"
      placeholder="Share what was helpful..."
      :maxlength="500"
      :rows="3"
    />

    <div>
      <BaseButton type="submit" :loading="props.loading">Submit feedback</BaseButton>
    </div>
  </form>
</template>
