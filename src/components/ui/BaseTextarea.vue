<script setup>
import { computed, useId } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
  maxlength: { type: Number, default: undefined },
  rows: { type: Number, default: 4 },
  disabled: { type: Boolean, default: false },
  required: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'blur'])
const id = useId()
const describedBy = computed(() => {
  const ids = []
  if (props.hint) ids.push(`${id}-hint`)
  if (props.error) ids.push(`${id}-err`)
  return ids.join(' ') || undefined
})
</script>

<template>
  <div class="field">
    <div class="row-between">
      <label v-if="label" :for="id">
        {{ label }}<span v-if="required" aria-hidden="true"> *</span>
      </label>
      <span v-if="maxlength" class="field-hint">{{ (modelValue || '').length }} / {{ maxlength }}</span>
    </div>
    <textarea
      :id="id"
      :value="modelValue"
      :placeholder="placeholder"
      :rows="rows"
      :maxlength="maxlength"
      :disabled="disabled"
      :required="required"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="describedBy"
      class="textarea"
      :class="{ 'input-error': Boolean(error) }"
      @input="emit('update:modelValue', $event.target.value)"
      @blur="emit('blur', $event)"
    />
    <span v-if="hint" :id="`${id}-hint`" class="field-hint">{{ hint }}</span>
    <span v-if="error" :id="`${id}-err`" class="field-error" role="alert">{{ error }}</span>
  </div>
</template>
