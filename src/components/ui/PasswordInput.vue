<script setup>
import { computed, ref, useId } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: 'Password' },
  placeholder: { type: String, default: '' },
  hint: { type: String, default: '' },
  error: { type: String, default: '' },
  autocomplete: { type: String, default: 'current-password' },
  required: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'blur'])
const id = useId()
const visible = ref(false)
const describedBy = computed(() => {
  const ids = []
  if (props.hint) ids.push(`${id}-hint`)
  if (props.error) ids.push(`${id}-err`)
  return ids.join(' ') || undefined
})
</script>

<template>
  <div class="field">
    <label :for="id">
      {{ label }}<span v-if="required" aria-hidden="true"> *</span>
    </label>
    <div class="pw-wrap">
      <input
        :id="id"
        :type="visible ? 'text' : 'password'"
        :value="modelValue"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
        class="input pw-input"
        :class="{ 'input-error': Boolean(error) }"
        @input="emit('update:modelValue', $event.target.value)"
        @blur="emit('blur', $event)"
      />
      <button
        type="button"
        class="pw-toggle"
        :aria-label="visible ? 'Hide password' : 'Show password'"
        @click="visible = !visible"
      >
        {{ visible ? 'Hide' : 'Show' }}
      </button>
    </div>
    <span v-if="hint" :id="`${id}-hint`" class="field-hint">{{ hint }}</span>
    <span v-if="error" :id="`${id}-err`" class="field-error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.pw-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.pw-input {
  padding-right: 4.2rem;
}
.pw-toggle {
  position: absolute;
  right: 0.35rem;
  min-height: 36px;
  padding: 0 0.6rem;
  border: none;
  background: transparent;
  color: var(--color-primary);
  font-size: var(--fs-xs);
  font-weight: 600;
  cursor: pointer;
  border-radius: var(--radius-sm);
}
</style>
