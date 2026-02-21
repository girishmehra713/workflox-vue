import { describe, it, expect, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'
import { z } from 'zod'
import SchemaForm from '@/components/config/SchemaForm.vue'

const testSchema = z.object({
  label: z.string().min(1, 'Required'),
  count: z.number().min(1, 'Must be at least 1'),
})

describe('SchemaForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders fields from schema', () => {
    const wrapper = mount(SchemaForm, {
      props: {
        schema: testSchema,
        modelValue: { label: '', count: 0 },
      },
    })
    const inputs = wrapper.findAll('input')
    expect(inputs.length).toBeGreaterThanOrEqual(2)
  })

  it('emits isValid false when input changes to invalid data', async () => {
    const wrapper = mount(SchemaForm, {
      props: {
        schema: testSchema,
        modelValue: { label: 'Valid', count: 5 },
      },
    })

    // Change to invalid data by updating prop
    await wrapper.setProps({ modelValue: { label: '', count: 0 } })
    await nextTick()
    await nextTick()

    const emitted = wrapper.emitted('update:isValid')
    expect(emitted).toBeTruthy()
    const lastVal = emitted![emitted!.length - 1][0]
    expect(lastVal).toBe(false)
  })

  it('emits isValid true when input changes to valid data', async () => {
    const wrapper = mount(SchemaForm, {
      props: {
        schema: testSchema,
        modelValue: { label: '', count: 0 },
      },
    })

    // Change to valid data
    await wrapper.setProps({ modelValue: { label: 'Test', count: 5 } })
    await nextTick()
    await nextTick()

    const emitted = wrapper.emitted('update:isValid')
    expect(emitted).toBeTruthy()
    const lastVal = emitted![emitted!.length - 1][0]
    expect(lastVal).toBe(true)
  })
})
