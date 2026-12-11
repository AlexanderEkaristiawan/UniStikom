<script setup>
import { computed } from 'vue'
import { DAY_ORDER } from '@/utils/availability'
import { DAY_LABELS } from '@/utils/constants'
import { timeOptions30Min } from '@/utils/dates'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  error: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue'])
const times = timeOptions30Min()

const byDay = computed(() => {
  const map = Object.fromEntries(DAY_ORDER.map((d) => [d, []]))
  props.modelValue.forEach((slot, idx) => {
    if (map[slot.day]) map[slot.day].push({ ...slot, _idx: idx })
  })
  return map
})

function addRange(day) {
  if (byDay.value[day].length >= 3 || props.modelValue.length >= 21) return
  emit('update:modelValue', [...props.modelValue, { day, start: '09:00', end: '12:00' }])
}

function updateRange(idx, field, val) {
  const next = props.modelValue.map((r, i) => (i === idx ? { ...r, [field]: val } : r))
  emit('update:modelValue', next)
}

function removeRange(idx) {
  const next = [...props.modelValue]
  next.splice(idx, 1)
  emit('update:modelValue', next)
}

function copyDayToWeekdays(sourceDay) {
  const sourceRanges = props.modelValue.filter((r) => r.day === sourceDay)
  if (!sourceRanges.length) return
  const weekdays = ['mon', 'tue', 'wed', 'thu', 'fri']
  const kept = props.modelValue.filter((r) => !weekdays.includes(r.day))
  const copied = []
  for (const d of weekdays) {
    for (const r of sourceRanges) {
      copied.push({ day: d, start: r.start, end: r.end })
    }
  }
  emit('update:modelValue', [...kept, ...copied].slice(0, 21))
}
</script>

<template>
  <div class="stack-sm">
    <div v-for="day in DAY_ORDER" :key="day" class="avail-day">
      <div class="row-between">
        <strong>{{ DAY_LABELS[day] }}</strong>
        <div class="row" style="gap: var(--space-2);">
          <button
            v-if="byDay[day].length > 0 && ['mon','tue','wed','thu','fri'].includes(day)"
            type="button"
            class="btn btn-ghost btn-sm"
            @click="copyDayToWeekdays(day)"
          >
            Copy to Mon–Fri
          </button>
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            :disabled="byDay[day].length >= 3 || modelValue.length >= 21"
            @click="addRange(day)"
          >
            + Add slot
          </button>
        </div>
      </div>

      <div v-if="byDay[day].length === 0" class="muted" style="font-size: var(--fs-xs);">
        Unavailable
      </div>

      <div v-for="r in byDay[day]" :key="r._idx" class="avail-row">
        <select
          class="select avail-select"
          :value="r.start"
          :aria-label="`${DAY_LABELS[day]} start time`"
          @change="updateRange(r._idx, 'start', $event.target.value)"
        >
          <option v-for="t in times" :key="t" :value="t">{{ t }}</option>
        </select>
        <span>to</span>
        <select
          class="select avail-select"
          :value="r.end"
          :aria-label="`${DAY_LABELS[day]} end time`"
          @change="updateRange(r._idx, 'end', $event.target.value)"
        >
          <option v-for="t in times" :key="t" :value="t">{{ t }}</option>
        </select>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          aria-label="Remove time range"
          @click="removeRange(r._idx)"
        >
          Remove
        </button>
      </div>
    </div>

    <span v-if="error" class="field-error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.avail-day {
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.avail-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}
.avail-select {
  width: 110px;
  min-height: 38px;
}
</style>
