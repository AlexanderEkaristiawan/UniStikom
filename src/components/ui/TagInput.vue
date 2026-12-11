<script setup>
import { ref, useId } from 'vue'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  label: { type: String, default: '' },
  placeholder: { type: String, default: 'Type and press Enter' },
  maxTags: { type: Number, default: 10 },
  maxLength: { type: Number, default: 30 },
  hint: { type: String, default: '' },
  error: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue'])
const id = useId()
const draft = ref('')

function addTag() {
  const clean = draft.value.trim().slice(0, props.maxLength)
  draft.value = ''
  if (!clean) return
  if (props.modelValue.length >= props.maxTags) return
  const exists = props.modelValue.some((t) => t.toLowerCase() === clean.toLowerCase())
  if (exists) return
  emit('update:modelValue', [...props.modelValue, clean])
}

function removeTag(index) {
  const next = [...props.modelValue]
  next.splice(index, 1)
  emit('update:modelValue', next)
}
</script>

<template>
  <div class="field">
    <label v-if="label" :for="id">{{ label }}</label>
    <div class="tag-input-row">
      <input
        :id="id"
        v-model="draft"
        type="text"
        :placeholder="modelValue.length >= maxTags ? `Max ${maxTags} items reached` : placeholder"
        :maxlength="maxLength"
        :disabled="modelValue.length >= maxTags"
        class="input"
        @keydown.enter.prevent="addTag"
      />
      <button
        type="button"
        class="btn btn-secondary"
        :disabled="!draft.trim() || modelValue.length >= maxTags"
        @click="addTag"
      >
        Add
      </button>
    </div>
    <div v-if="modelValue.length" class="tag-list">
      <span v-for="(tag, idx) in modelValue" :key="tag" class="tag-pill">
        {{ tag }}
        <button type="button" class="tag-rm" :aria-label="`Remove ${tag}`" @click="removeTag(idx)">×</button>
      </span>
    </div>
    <span v-if="hint" class="field-hint">{{ hint }}</span>
    <span v-if="error" class="field-error" role="alert">{{ error }}</span>
  </div>
</template>

<style scoped>
.tag-input-row {
  display: flex;
  gap: var(--space-2);
}
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-1);
}
.tag-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: 600;
}
.tag-rm {
  border: none;
  background: transparent;
  color: inherit;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  padding: 0 0.15rem;
}
</style>
