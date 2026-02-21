<script setup lang="ts">
defineProps<{
  label: string
  modelValue: number | undefined
  placeholder?: string
  error?: string
  required?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

function handleInput(event: Event) {
  const val = (event.target as HTMLInputElement).value
  emit('update:modelValue', val === '' ? undefined : Number(val))
}
</script>

<template>
  <div class="flex flex-col gap-1">
    <label class="text-[11px] font-medium text-[var(--color-text-muted)]">
      {{ label }}
      <span v-if="required" class="text-red-400">*</span>
    </label>
    <input
      type="number"
      :value="modelValue"
      @input="handleInput"
      :placeholder="placeholder"
      class="w-full px-2.5 py-1.5 text-xs rounded-md border bg-[var(--color-bg)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)] transition-colors"
      :class="error ? 'border-red-500' : 'border-[var(--color-border)]'"
    />
    <span v-if="error" class="text-[10px] text-red-400">{{ error }}</span>
  </div>
</template>
