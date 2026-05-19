<script setup lang="ts">
import { useDateTimeInput } from './composables/useDateTimeInput'
import type { DateTimeInputProps, LitSeg, AmpmSeg, EditSeg } from './types/dateTimeInput'

const props = withDefaults(defineProps<DateTimeInputProps>(), {
  clearable: true,
  clearLabel: 'Clear',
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
      v-if="clearable"
      type="button"
      class="clear-btn"
      :class="{ show: hasValue, 'keep-clear-space': keepClearSpace }"
      :aria-label="clearLabel"
      @mousedown.prevent
      @keydown.stop
      @click="clear"
    >
      <slot name="clear">x</slot>
    </button>
  </div>
</template>

<style scoped>
.dt {
  --_dt-primary: #0066cc;
  --_dt-padding-block: 2px;
  --_dt-padding-inline: 6px;
  --_dt-gap-margin-block: 0;
  --_dt-gap-margin-inline: 6px;
  --_dt-clear-padding-block: 2px;
  --_dt-clear-padding-inline: 2px;
  --_dt-clear-margin-start: 4px;
  --_dt-clear-margin-end: 2px;

  --_dt-font-family: monospace;
  --_dt-line-height: 1.5;
  --_dt-padding: var(--_dt-padding-block) var(--dt-padding-inline);
  --_dt-border: 1px solid #aaa;
  --_dt-border-radius: 0;
  --_dt-focus-border-color: var(--_dt-primary);
  --_dt-focus-shadow: 0 0 0 2px rgba(0, 102, 204, 0.2);
  --_dt-sep-color: #888;
  --_dt-gap-margin: var(--_dt-gap-margin-block) var(--_dt-gap-margin-inline);
  --_dt-cursor-bg: var(--_dt-primary);
  --_dt-cursor-color: #fff;
  --_dt-segment-radius: 0;
  --_dt-selected-bg: var(--_dt-primary);
  --_dt-selected-color: #fff;
  --_dt-clear-padding: var(--_dt-clear-padding-block) var(--_dt-clear-padding-inline);
  --_dt-clear-color: #888;
  --_dt-clear-hover-color: #333;

  display: inline-flex;
  align-items: baseline;
  font-family: var(--dt-font-family, var(--_dt-font-family));
  font-size: inherit;
  line-height: var(--dt-line-height, var(--_dt-line-height));
  padding: var(--dt-padding, var(--_dt-padding));
  border: var(--dt-border, 1px solid #aaa);
  border-radius: var(--dt-border-radius, var(--_dt-border-radius));
  cursor: text;
  user-select: none;
  outline: none;
}

.dt.focused {
  border-color: var(--dt-focus-border-color, var(--_dt-focus-border-color));
  box-shadow: var(--dt-focus-shadow, var(--_dt-focus-shadow));
}

.sep {
  color: var(--dt-sep-color, var(--_dt-sep-color));
}

/* gap between date, time and am/pm */
.sep.gap {
  margin: var(--dt-gap-margin, var(--_dt-gap-margin));
}

.ch {
  min-width: 1ch;
  white-space: pre;
}

.ch.cursor,
.ampm.cursor {
  background: var(--dt-cursor-bg, var(--_dt-cursor-bg));
  color: var(--dt-cursor-color, var(--_dt-cursor-color));
  border-radius: var(--dt-segment-radius, var(--_dt-segment-radius));
}

.dt.all-selected {
  .ch,
  .ampm,
  .sep {
    background: var(--dt-selected-bg, var(--_dt-selected-bg));
    color: var(--dt-selected-color, var(--_dt-selected-color));
    border-radius: var(--dt-segment-radius, var(--_dt-segment-radius));
  }
}

.clear-btn {
  margin-inline: var(--dt-clear-margin-start, var(--_dt-clear-margin-start))
    var(--dt-clear-margin-end, var(--_dt-clear-margin-end));
  padding: var(--dt-clear-padding, var(--_dt-clear-padding));
  border: none;
  background: none;
  color: var(--dt-clear-color, var(--_dt-clear-color));
  cursor: pointer;
  font: inherit;
  line-height: 1;
  display: none;
  visibility: hidden;

  &.show {
    visibility: visible;
    display: inline;
  }

  &.keep-clear-space {
    display: inline;
  }

  &:hover,
  &:focus {
    color: var(--dt-clear-hover-color, var(--_dt-clear-hover-color));
  }
  &:focus {
    outline: 2px solid var(--dt-focus-border-color, var(--_dt-focus-border-color));
    border-radius: var(--dt-border-radius, var(--_dt-border-radius));
  }
}
</style>
