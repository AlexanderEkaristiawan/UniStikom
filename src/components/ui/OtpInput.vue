<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  error: { type: String, default: '' },
  autoFocus: { type: Boolean, default: true }
})

const emit = defineEmits(['update:modelValue', 'complete'])
const digits = ref(['', '', '', '', '', ''])
const inputs = ref([])

watch(
  () => props.modelValue,
  (val) => {
    const clean = String(val ?? '').replace(/\D/g, '').slice(0, 6)
    const next = Array.from({ length: 6 }, (_, i) => clean[i] || '')
    if (next.join('') !== digits.value.join('')) {
      digits.value = next
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (props.autoFocus) {
    nextTick(() => inputs.value[0]?.focus())
  }
})

function sync() {
  const joined = digits.value.join('')
  emit('update:modelValue', joined)
  if (joined.length === 6 && /^\d{6}$/.test(joined)) {
    emit('complete', joined)
  }
}

function onInput(index, e) {
  const raw = e.target.value.replace(/\D/g, '')
  if (!raw) {
    digits.value[index] = ''
    sync()
    return
  }
  if (raw.length > 1) {
    for (let i = 0; i < 6 && i < raw.length; i++) {
      digits.value[i] = raw[i]
    }
    sync()
    const target = Math.min(5, raw.length)
    inputs.value[target]?.focus()
    return
  }
  digits.value[index] = raw
  sync()
  if (index < 5) {
    inputs.value[index + 1]?.focus()
  }
}

function onKeydown(index, e) {
  if (e.key === 'Backspace' && !digits.value[index] && index > 0) {
    digits.value[index - 1] = ''
    sync()
    inputs.value[index - 1]?.focus()
  } else if (e.key === 'ArrowLeft' && index > 0) {
    e.preventDefault()
    inputs.value[index - 1]?.focus()
  } else if (e.key === 'ArrowRight' && index < 5) {
    e.preventDefault()
    inputs.value[index + 1]?.focus()
  }
}

function onPaste(e) {
  const text = e.clipboardData?.getData('text') || ''
  const clean = text.replace(/\D/g, '').slice(0, 6)
  if (!clean) return
  e.preventDefault()
  for (let i = 0; i < 6; i++) {
    digits.value[i] = clean[i] || ''
  }
  sync()
  inputs.value[Math.min(5, clean.length)]?.focus()
}
</script>

<template>
  <div class="field">
    <div class="otp-grid" role="group" aria-label="6-digit verification code" @paste="onPaste">
      <input
        v-for="(_, i) in 6"
        :key="i"
        :ref="(el) => (inputs[i] = el)"
        type="text"
        inputmode="numeric"
        maxlength="6"
        :autocomplete="i === 0 ? 'one-time-code' : 'off'"
        :value="digits[i]"
        :disabled="disabled"
        :aria-label="`Digit ${i + 1} of 6`"
        class="otp-box"
        :class="{ 'input-error': Boolean(error) }"
        @input="onInput(i, $event)"
        @keydown="onKeydown(i, $event)"
      />
    </div>
    <span v-if="error" class="field-error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.otp-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--space-2);
  max-width: 340px;
}
.otp-box {
  width: 100%;
  height: 52px;
  text-align: center;
  font-family: var(--font-mono);
  font-size: var(--fs-xl);
  font-weight: 700;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
}
</style>
