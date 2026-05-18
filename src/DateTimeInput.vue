<script setup lang="ts">
import { useDateTimeInput } from './composables/useDateTimeInput'
import type { DateTimeInputProps, LitSeg, AmpmSeg, EditSeg } from './types/dateTimeInput'

const props = withDefaults(defineProps<DateTimeInputProps>(), {
  clearable: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: Date | null]
}>()

const {
  segments,
  focused,
  hasValue,
  isAllSelected,
  activeSegIdx,
  activeCursorPos,
  ariaLabel,
  ampmDisplay,
  selectField,
  onFocus,
  onBlur,
  onKey,
  clear,
} = useDateTimeInput(props, emit)
</script>

<template>
  <div
    class="dt"
    :class="{ focused, 'all-selected': isAllSelected }"
    tabindex="0"
    role="textbox"
    :aria-label="ariaLabel"
    @keydown="onKey"
    @focus="onFocus"
    @blur="onBlur"
  >
    <template v-for="(seg, i) in segments" :key="i">
      <span v-if="seg.type === 'literal'" class="sep" :class="{ gap: (seg as LitSeg).gap }">{{
        (seg as LitSeg).value
      }}</span>

      <span
        v-else-if="seg.type === 'ampm'"
        class="ampm"
        :class="{ cursor: focused && activeSegIdx === i }"
        @click="selectField(i, 0)"
        >{{ ampmDisplay(seg as AmpmSeg) }}</span
      >

      <template v-else>
        <span
          v-for="(ch, ci) in (seg as EditSeg).chars"
          :key="ci"
          class="ch"
          :class="{ cursor: focused && activeSegIdx === i && activeCursorPos === ci }"
          @click="selectField(i, ci)"
          >{{ ch === '_' ? (seg as EditSeg).placeholder : ch }}</span
        >
      </template>
    </template>

    <button
      v-if="props.clearable && hasValue"
      type="button"
      class="clear-btn"
      tabindex="-1"
      @mousedown.prevent
      @click="clear"
    >
      <slot name="clear">x</slot>
    </button>
  </div>
</template>

<style scoped>
.dt {
  display: inline-flex;
  align-items: baseline;
  font-family: monospace;
  font-size: inherit;
  line-height: 1.5;
  padding: 2px 6px;
  border: 1px solid #aaa;
  border-radius: 3px;
  cursor: text;
  user-select: none;
  outline: none;
}

.dt.focused {
  border-color: #0066cc;
  box-shadow: 0 0 0 2px rgba(0, 102, 204, 0.2);
}

.sep {
  color: #888;
}

.sep.gap {
  margin: 0 0.3em;
}

.ch {
  min-width: 1ch;
  white-space: pre; /* prevent space chars from collapsing */
}

.ch.cursor,
.ampm.cursor {
  background: #0066cc;
  color: #fff;
  border-radius: 1px;
  outline: 1px solid #004499; /* always visible even when content is whitespace */
}

.dt.all-selected .ch,
.dt.all-selected .ampm {
  background: #0066cc;
  color: #fff;
  border-radius: 1px;
}

.clear-btn {
  margin-left: 4px;
  padding: 0 2px;
  border: none;
  background: none;
  color: #888;
  cursor: pointer;
  font: inherit;
  line-height: 1;
}

.clear-btn:hover {
  color: #333;
}
</style>
