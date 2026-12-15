<script setup>
import { computed } from 'vue'
import Avatar from '@/components/ui/Avatar.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { DAY_SHORT } from '@/utils/constants'
import { dayKey } from '@/utils/availability'

const props = defineProps({
  volunteer: { type: Object, required: true },
  preferredDate: { type: String, default: '' },
  selected: { type: Boolean, default: false }
})

defineEmits(['select'])

const dayRanges = computed(() => {
  if (!props.preferredDate) return []
  const d = dayKey(props.preferredDate)
  return (props.volunteer.availability || []).filter((r) => r.day === d)
})

const availabilityText = computed(() => {
  if (props.volunteer.fitsTime && props.volunteer.isSlotFree !== false) {
    const d = dayKey(props.preferredDate)
    const first = dayRanges.value[0]
    return first ? `Available ${DAY_SHORT[d]} ${first.start}–${first.end}` : 'Available at your time'
  }
  return 'Not available at your preferred time'
})
</script>

<template>
  <article class="card vol-card" :class="{ selected }">
    <div class="row-between" style="align-items: flex-start;">
      <div class="row">
        <Avatar :name="volunteer.displayName" :uid="volunteer.uid" :size="44" />
        <div>
          <h3 style="margin-bottom: 2px;">{{ volunteer.displayName }}</h3>
          <div class="muted" style="font-size: var(--fs-xs);">
            {{ volunteer.programme || 'STIKOM Bali student' }}
          </div>
        </div>
      </div>

      <span
        class="badge"
        :class="volunteer.fitsTime && volunteer.isSlotFree !== false ? 'badge-completed' : 'badge-cancelled'"
      >
        {{ availabilityText }}
      </span>
    </div>

    <p v-if="volunteer.bio" style="font-size: var(--fs-sm); margin: 0;">{{ volunteer.bio }}</p>

    <div class="row" style="gap: var(--space-2);">
      <span v-for="s in (volunteer.skills || []).slice(0, 5)" :key="s" class="badge badge-info">
        {{ s }}
      </span>
    </div>

    <div class="row-between" style="font-size: var(--fs-sm);">
      <div class="row" style="gap: var(--space-3);">
        <span>
          <template v-if="volunteer.ratingCount > 0">
            ★ {{ volunteer.ratingAvg }} ({{ volunteer.ratingCount }})
          </template>
          <template v-else>
            ★ New
          </template>
        </span>
        <span class="muted">{{ volunteer.completedCount || 0 }} completed</span>
        <span class="muted">
          {{ (volunteer.supportModes || []).map((m) => (m === 'f2f' ? 'Face-to-face' : 'Virtual')).join(' · ') }}
        </span>
      </div>

      <BaseButton :variant="selected ? 'primary' : 'secondary'" size="sm" @click="$emit('select', volunteer)">
        {{ selected ? 'Selected' : 'Select' }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.vol-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.vol-card.selected {
  border-color: var(--color-primary);
  box-shadow: var(--focus-ring);
}
</style>
