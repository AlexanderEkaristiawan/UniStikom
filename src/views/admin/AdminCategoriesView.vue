<script setup>
import { onMounted, reactive, ref } from 'vue'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import AdminNav from '@/components/layout/AdminNav.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import LoadingState from '@/components/ui/LoadingState.vue'
import TagInput from '@/components/ui/TagInput.vue'
import { db } from '@/services/firebase'
import { useUiStore } from '@/stores/ui'
import { useVolunteersStore } from '@/stores/volunteers'
import { mapErrorMessage } from '@/utils/validators'

const volunteers = useVolunteersStore()
const ui = useUiStore()

const saving = ref(false)
const editingId = ref('')
const form = reactive({
  id: '',
  name: '',
  description: '',
  examples: [],
  order: 1,
  active: true
})

onMounted(() => {
  volunteers.loadCategories(true)
})

function startEdit(cat) {
  editingId.value = cat.id
  form.id = cat.id
  form.name = cat.name
  form.description = cat.description || ''
  form.examples = [...(cat.examples || [])]
  form.order = cat.order || 1
  form.active = cat.active !== false
}

function resetForm() {
  editingId.value = ''
  form.id = ''
  form.name = ''
  form.description = ''
  form.examples = []
  form.order = volunteers.categories.length + 1
  form.active = true
}

async function handleSave() {
  const id = (editingId.value || form.id).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_')
  if (!id || !form.name.trim()) {
    ui.toast('Category ID and name are required.', 'error')
    return
  }

  saving.value = true
  try {
    await setDoc(
      doc(db, 'supportCategories', id),
      {
        name: form.name.trim(),
        description: form.description.trim(),
        examples: form.examples,
        order: Number(form.order) || 1,
        active: Boolean(form.active),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    )
    await volunteers.loadCategories(true)
    resetForm()
    ui.toast('Category saved.', 'success')
  } catch (err) {
    ui.toast(mapErrorMessage(err), 'error')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="stack">
    <h1>Categories</h1>
    <AdminNav />

    <div class="grid-2" style="align-items: flex-start;">
      <form class="card stack" @submit.prevent="handleSave">
        <h2>{{ editingId ? `Edit "${editingId}"` : 'Add category' }}</h2>
        <BaseInput
          v-model="form.id"
          label="Category ID"
          placeholder="e.g. career_prep"
          :readonly="Boolean(editingId)"
          required
        />
        <BaseInput v-model="form.name" label="Name" required />
        <BaseTextarea v-model="form.description" label="Description" :rows="2" />
        <TagInput v-model="form.examples" label="Example topics" />
        <BaseInput v-model="form.order" label="Display order" type="number" min="1" />
        <label class="row" style="gap: var(--space-2); cursor: pointer;">
          <input v-model="form.active" type="checkbox" style="width: 18px; height: 18px;" />
          <span>Active (visible for new requests &amp; volunteers)</span>
        </label>
        <div class="row">
          <BaseButton type="submit" :loading="saving">Save category</BaseButton>
          <BaseButton v-if="editingId" variant="secondary" @click="resetForm">Cancel</BaseButton>
        </div>
      </form>

      <div class="card stack-sm">
        <h2>Existing categories</h2>
        <LoadingState v-if="volunteers.loadingCategories" label="Loading..." />
        <div v-else class="stack-sm">
          <div v-for="c in volunteers.categories" :key="c.id" class="cat-row">
            <div class="row-between">
              <div>
                <strong>{{ c.order }}. {{ c.name }}</strong>
                <span class="badge" :class="c.active !== false ? 'badge-completed' : 'badge-muted'" style="margin-left: 0.4rem;">
                  {{ c.active !== false ? 'Active' : 'Inactive' }}
                </span>
              </div>
              <BaseButton variant="secondary" size="sm" @click="startEdit(c)">Edit</BaseButton>
            </div>
            <div class="muted" style="font-size: var(--fs-xs);">{{ c.description }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cat-row {
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border);
}
.cat-row:last-child {
  border-bottom: none;
}
</style>
