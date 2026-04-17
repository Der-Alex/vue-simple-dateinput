import { nextTick } from 'vue'
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DateTimeInput from '../DateTimeInput.vue'

// Helper: get all editable character spans as an array of strings
function chars(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.ch').map((el) => el.text())
}

describe('DateTimeInput – Delete key', () => {
  it('clears only the active segment, leaving others intact', async () => {
    const wrapper = mount(DateTimeInput, {
      props: { modelValue: new Date(1970, 0, 1, 10, 30, 45), type: 'time' },
    })

    // Focus activates the first editable field (hour)
    await wrapper.trigger('focus')
    await wrapper.trigger('keydown', { key: 'Delete' })

    const c = chars(wrapper)
    // hour (index 0–1) should be cleared
    expect(c[0]).toBe('_')
    expect(c[1]).toBe('_')
    // minute (index 2–3) must be untouched
    expect(c[2]).toBe('3')
    expect(c[3]).toBe('0')
    // second (index 4–5) must be untouched
    expect(c[4]).toBe('4')
    expect(c[5]).toBe('5')
  })

  it('does not wipe other segments when the parent echoes null back via v-model', async () => {
    const wrapper = mount(DateTimeInput, {
      props: { modelValue: new Date(1970, 0, 1, 10, 30, 45), type: 'time' },
    })

    await wrapper.trigger('focus')
    await wrapper.trigger('keydown', { key: 'Delete' })

    // Simulate what a v-model parent does: receive the emitted null and pass it back as prop
    await wrapper.setProps({ modelValue: null })
    await nextTick()

    const c = chars(wrapper)
    // minute and second were NOT part of the delete — they must survive the round-trip
    expect(c[2]).toBe('3')
    expect(c[3]).toBe('0')
    expect(c[4]).toBe('4')
    expect(c[5]).toBe('5')
  })

  it('clears all segments when null is set externally without prior user interaction', async () => {
    const wrapper = mount(DateTimeInput, {
      props: { modelValue: new Date(1970, 0, 1, 10, 30, 45), type: 'time' },
    })

    // No keydown, no internal emit — parent programmatically clears the field
    await wrapper.setProps({ modelValue: null })
    await nextTick()

    expect(chars(wrapper).every((c) => c === '_')).toBe(true)
  })

  it('emits null when a segment is cleared', async () => {
    const wrapper = mount(DateTimeInput, {
      props: { modelValue: new Date(1970, 0, 1, 10, 30, 45), type: 'time' },
    })

    await wrapper.trigger('focus')
    await wrapper.trigger('keydown', { key: 'Delete' })

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted![emitted!.length - 1]![0]).toBeNull()
  })
})
