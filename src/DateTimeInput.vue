<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type FieldType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

interface EditSeg {
  type: FieldType
  chars: string[] // '_' is the internal "empty" sentinel
  placeholder: string // char shown per position when chars[i] === '_'
  width: number
  min: number
  max: number
  is12h?: boolean // true when built from h/hh tokens (12-hour clock)
}

interface AmpmSeg {
  type: 'ampm'
  value: 'AM' | 'PM' | null // null = not yet entered
  placeholder: string // char shown (×2) when value === null
  uppercase: boolean // A token → 'AM'/'PM', a token → 'am'/'pm'
}

interface LitSeg {
  type: 'literal'
  value: string
  gap?: boolean
}

type Seg = EditSeg | AmpmSeg | LitSeg

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FIELD_CFG: Record<FieldType, { width: number; min: number; max: number }> = {
  year: { width: 4, min: 1, max: 9999 },
  month: { width: 2, min: 1, max: 12 },
  day: { width: 2, min: 1, max: 31 },
  hour: { width: 2, min: 0, max: 23 },
  minute: { width: 2, min: 0, max: 59 },
  second: { width: 2, min: 0, max: 59 },
}

// ---------------------------------------------------------------------------
// Props / Emits
// ---------------------------------------------------------------------------

const props = defineProps<{
  modelValue?: Date | null
  locale?: string
  type?: 'date' | 'datetime' | 'time'
  /**
   * Custom format string. Supported tokens:
   *   YYYY / yyyy  – 4-digit year
   *   MM           – month (01-12, uppercase M)
   *   DD / dd      – day   (01-31)
   *   HH           – hour  24-h (00-23)
   *   hh / h       – hour  12-h (01-12), pair with A/a for AM/PM
   *   mm           – minutes when an hour token is present, otherwise month
   *   ss / s       – seconds
   *   A            – AM/PM (uppercase display)
   *   a            – AM/PM (lowercase display)
   *
   * Examples:
   *   'DD/MM/YYYY HH:mm:ss'   – European 24-h
   *   'MM/DD/YYYY h:mm:ss A'  – US 12-h
   *   'dd/mm/yyyy'            – date-only (mm = month, no hour token)
   */
  dateFormat?: string
  /**
   * Placeholder character used for unfilled positions.
   * Default (when omitted): the format token letters (e.g. 'M', 'D', 'Y', 'h', …).
   * A single space ' ' is valid – no trimming is applied.
   */
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Date | null]
}>()

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const segments = ref<Seg[]>([])
const focused = ref(false)
const activeSegIdx = ref(-1)
const activeCursorPos = ref(0)

// Prevents the modelValue watcher from clearing all segments when null is
// emitted by our own tryEmit (e.g. after Delete). The watcher should only
// reset segments when null arrives from an external prop change.
let _skipWatch = false

// ---------------------------------------------------------------------------
// Type guards
// ---------------------------------------------------------------------------

function isEdit(seg: Seg): seg is EditSeg {
  return seg.type !== 'literal' && seg.type !== 'ampm'
}

function isAmpm(seg: Seg): seg is AmpmSeg {
  return seg.type === 'ampm'
}

// ---------------------------------------------------------------------------
// Placeholder helpers
// ---------------------------------------------------------------------------

/** Returns the placeholder char to use, respecting the prop override. */
function ph(defaultChar: string): string {
  return props.placeholder !== undefined ? props.placeholder : defaultChar
}

// ---------------------------------------------------------------------------
// Format parser  (used when dateFormat prop is provided)
// ---------------------------------------------------------------------------

function tokenToSeg(token: string, withHour: boolean): Seg {
  // Default placeholder = first char of the token (e.g. 'M' for 'MM', 'Y' for 'YYYY').
  // ampm always defaults to '_' so it doesn't look like a filled value.
  const defaultPh = token[0]!

  switch (token) {
    case 'YYYY':
    case 'yyyy':
      return {
        type: 'year',
        chars: Array(4).fill('_'),
        placeholder: ph(defaultPh),
        width: 4,
        min: 1,
        max: 9999,
      }
    case 'MM':
      return {
        type: 'month',
        chars: Array(2).fill('_'),
        placeholder: ph(defaultPh),
        width: 2,
        min: 1,
        max: 12,
      }
    case 'DD':
    case 'dd':
      return {
        type: 'day',
        chars: Array(2).fill('_'),
        placeholder: ph(defaultPh),
        width: 2,
        min: 1,
        max: 31,
      }
    case 'HH':
      return {
        type: 'hour',
        chars: Array(2).fill('_'),
        placeholder: ph(defaultPh),
        width: 2,
        min: 0,
        max: 23,
      }
    case 'hh':
    case 'h':
      return {
        type: 'hour',
        chars: Array(2).fill('_'),
        placeholder: ph(defaultPh),
        width: 2,
        min: 1,
        max: 12,
        is12h: true,
      }
    case 'mm':
      return withHour
        ? {
            type: 'minute',
            chars: Array(2).fill('_'),
            placeholder: ph(defaultPh),
            width: 2,
            min: 0,
            max: 59,
          }
        : {
            type: 'month',
            chars: Array(2).fill('_'),
            placeholder: ph(defaultPh),
            width: 2,
            min: 1,
            max: 12,
          }
    case 'ss':
    case 's':
      return {
        type: 'second',
        chars: Array(2).fill('_'),
        placeholder: ph(defaultPh),
        width: 2,
        min: 0,
        max: 59,
      }
    case 'A':
      return { type: 'ampm', value: null, placeholder: ph('_'), uppercase: true }
    case 'a':
      return { type: 'ampm', value: null, placeholder: ph('_'), uppercase: false }
    default:
      return { type: 'literal', value: token }
  }
}

function parseFormat(fmt: string): Seg[] {
  const re = /YYYY|yyyy|MM|DD|dd|HH|hh|mm|ss|h|s|A|a/g

  // First pass: collect tokens to detect whether an hour token is present
  // (needed to disambiguate 'mm' as minutes vs. month)
  const tokens: string[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(fmt)) !== null) tokens.push(m[0])
  const withHour = tokens.some((t) => t === 'HH' || t === 'hh' || t === 'h')

  // Second pass: build segments
  re.lastIndex = 0
  const result: Seg[] = []
  let last = 0
  while ((m = re.exec(fmt)) !== null) {
    if (m.index > last) result.push({ type: 'literal', value: fmt.slice(last, m.index) })
    result.push(tokenToSeg(m[0], withHour))
    last = re.lastIndex
  }
  if (last < fmt.length) result.push({ type: 'literal', value: fmt.slice(last) })

  // Mark literals between different major sections (date/time/ampm) as gaps
  const dateFields = new Set<string>(['year', 'month', 'day'])
  const timeFields = new Set<string>(['hour', 'minute', 'second'])
  function sectionOf(s: Seg): 'date' | 'time' | 'ampm' | null {
    if (isEdit(s)) return dateFields.has(s.type) ? 'date' : timeFields.has(s.type) ? 'time' : null
    if (isAmpm(s)) return 'ampm'
    return null
  }
  for (let i = 0; i < result.length; i++) {
    const seg = result[i]!
    if (seg.type !== 'literal') continue
    let prev: 'date' | 'time' | 'ampm' | null = null
    for (let j = i - 1; j >= 0; j--) {
      const s = sectionOf(result[j]!)
      if (s) {
        prev = s
        break
      }
    }
    let next: 'date' | 'time' | 'ampm' | null = null
    for (let j = i + 1; j < result.length; j++) {
      const s = sectionOf(result[j]!)
      if (s) {
        next = s
        break
      }
    }
    if (prev && next && prev !== next) (seg as LitSeg).gap = true
  }

  return result
}

// ---------------------------------------------------------------------------
// Segment builders
// ---------------------------------------------------------------------------

function getLocale(): string {
  return props.locale ?? (typeof navigator !== 'undefined' ? navigator.language : 'en-US')
}

function buildLocaleSegments(): Seg[] {
  const inputType = props.type ?? 'datetime'
  const showDate = inputType === 'date' || inputType === 'datetime'
  const showTime = inputType === 'time' || inputType === 'datetime'
  const localePh = ph('_')

  const result: Seg[] = []

  if (showDate) {
    // day=15, month=01 (Jan), year=2025: all distinct so formatToParts reveals order
    const parts = new Intl.DateTimeFormat(getLocale(), {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(2025, 0, 15))

    for (const p of parts) {
      if (p.type === 'day' || p.type === 'month' || p.type === 'year') {
        const ft = p.type as FieldType
        const cfg = FIELD_CFG[ft]
        result.push({
          type: ft,
          chars: Array<string>(cfg.width).fill('_'),
          placeholder: localePh,
          ...cfg,
        })
      } else if (p.type === 'literal') {
        result.push({ type: 'literal', value: p.value })
      }
    }
  }

  if (showDate && showTime) result.push({ type: 'literal', value: ' ', gap: true })

  if (showTime) {
    const timeFields: FieldType[] = ['hour', 'minute', 'second']
    for (let i = 0; i < timeFields.length; i++) {
      if (i > 0) result.push({ type: 'literal', value: ':' })
      const ft = timeFields[i]!
      const cfg = FIELD_CFG[ft]
      result.push({
        type: ft,
        chars: Array<string>(cfg.width).fill('_'),
        placeholder: localePh,
        ...cfg,
      })
    }
  }

  return result
}

function buildSegments() {
  const result = props.dateFormat ? parseFormat(props.dateFormat) : buildLocaleSegments()
  activeSegIdx.value = -1
  activeCursorPos.value = 0
  segments.value = result
  if (props.modelValue instanceof Date) syncFromDate(props.modelValue)
}

// ---------------------------------------------------------------------------
// Editable index list (numeric fields + ampm, for cursor navigation)
// ---------------------------------------------------------------------------

const editIdxs = computed(() =>
  segments.value.reduce<number[]>((acc, s, i) => {
    if (isEdit(s) || isAmpm(s)) acc.push(i)
    return acc
  }, []),
)

// ---------------------------------------------------------------------------
// Date ↔ segment sync
// ---------------------------------------------------------------------------

function syncFromDate(d: Date) {
  const hour24 = d.getHours()
  for (const seg of segments.value) {
    if (isAmpm(seg)) {
      seg.value = hour24 < 12 ? 'AM' : 'PM'
      continue
    }
    if (!isEdit(seg)) continue
    let v: number
    switch (seg.type) {
      case 'year':
        v = d.getFullYear()
        break
      case 'month':
        v = d.getMonth() + 1
        break
      case 'day':
        v = d.getDate()
        break
      case 'hour':
        v = seg.is12h ? hour24 % 12 || 12 : hour24
        break
      case 'minute':
        v = d.getMinutes()
        break
      case 'second':
        v = d.getSeconds()
        break
    }
    seg.chars = String(v).padStart(seg.width, '0').split('')
  }
}

function getVal(seg: EditSeg): number | null {
  if (seg.chars.some((c) => c === '_')) return null
  return parseInt(seg.chars.join(''), 10)
}

function setVal(seg: EditSeg, v: number) {
  seg.chars = String(Math.max(seg.min, Math.min(seg.max, v)))
    .padStart(seg.width, '0')
    .split('')
}

function dayMax(): number {
  const ms = segments.value.find((s) => s.type === 'month') as EditSeg | undefined
  const ys = segments.value.find((s) => s.type === 'year') as EditSeg | undefined
  const m = ms ? getVal(ms) : null
  const y = ys ? getVal(ys) : null
  return m !== null && y !== null ? new Date(y, m, 0).getDate() : 31
}

// Clamp the day segment to the actual max for the current month/year.
// Called before every emit so that changing month or year retroactively
// corrects a day that is now out of range (e.g. Feb 31 → Feb 28).
function clampDay() {
  const daySeg = segments.value.find((s) => s.type === 'day') as EditSeg | undefined
  if (!daySeg) return
  const val = getVal(daySeg)
  if (val === null) return
  const max = dayMax()
  if (val > max) setVal(daySeg, max)
}

// Derive what kind of input this is from the actual segments present
const derivedType = computed<'date' | 'time' | 'datetime'>(() => {
  const hasDate = segments.value.some((s) => isEdit(s) && ['year', 'month', 'day'].includes(s.type))
  const hasTime = segments.value.some(
    (s) => (isEdit(s) && ['hour', 'minute', 'second'].includes(s.type)) || isAmpm(s),
  )
  if (hasDate && hasTime) return 'datetime'
  if (hasDate) return 'date'
  return 'time'
})

function tryEmit() {
  clampDay()
  const v: Partial<Record<FieldType, number>> = {}

  for (const seg of segments.value) {
    if (!isEdit(seg)) continue
    const n = getVal(seg)
    if (n === null) {
      _skipWatch = true
      emit('update:modelValue', null)
      return
    }
    v[seg.type] = n
  }

  // 12-hour → 24-hour conversion
  const hourSeg = segments.value.find((s) => isEdit(s) && s.type === 'hour') as EditSeg | undefined
  if (hourSeg?.is12h) {
    const ampmSeg = segments.value.find(isAmpm)
    if (ampmSeg) {
      if (ampmSeg.value === null) {
        _skipWatch = true
        emit('update:modelValue', null)
        return
      }
      const h = v.hour!
      v.hour = ampmSeg.value === 'AM' ? (h === 12 ? 0 : h) : h === 12 ? 12 : h + 12
    }
  }

  _skipWatch = true
  const dt = derivedType.value
  if (dt === 'date') {
    emit('update:modelValue', new Date(v.year!, v.month! - 1, v.day!, 0, 0, 0))
  } else if (dt === 'time') {
    emit('update:modelValue', new Date(1970, 0, 1, v.hour ?? 0, v.minute ?? 0, v.second ?? 0))
  } else {
    emit(
      'update:modelValue',
      new Date(v.year!, v.month! - 1, v.day!, v.hour ?? 0, v.minute ?? 0, v.second ?? 0),
    )
  }
}

// ---------------------------------------------------------------------------
// AM/PM display
// ---------------------------------------------------------------------------

function ampmDisplay(seg: AmpmSeg): string {
  if (seg.value === null) return seg.placeholder + seg.placeholder
  return seg.uppercase ? seg.value : seg.value.toLowerCase()
}

// ---------------------------------------------------------------------------
// Focus / blur / field selection
// ---------------------------------------------------------------------------

function selectField(segIdx: number, charPos: number) {
  activeSegIdx.value = segIdx
  activeCursorPos.value = charPos
}

function onFocus() {
  focused.value = true
  if (activeSegIdx.value === -1) {
    activeSegIdx.value = editIdxs.value[0] ?? -1
    activeCursorPos.value = 0
  }
}

function onBlur() {
  focused.value = false
}

// ---------------------------------------------------------------------------
// Keyboard
// ---------------------------------------------------------------------------

function onKey(e: KeyboardEvent) {
  if (e.key === 'Tab' || activeSegIdx.value === -1) return
  e.preventDefault()

  const seg = segments.value[activeSegIdx.value]
  const k = e.key

  // AM/PM segment — special handling
  if (seg && isAmpm(seg)) {
    if (k.toLowerCase() === 'a') {
      seg.value = 'AM'
      tryEmit()
    } else if (k.toLowerCase() === 'p') {
      seg.value = 'PM'
      tryEmit()
    } else if (k === 'ArrowUp' || k === 'ArrowDown') {
      adjustField(1)
    } else if (k === 'ArrowLeft') {
      moveCursorLeft()
    } else if (k === 'ArrowRight') {
      moveCursorRight()
    } else if (k === 'Backspace') {
      doBackspace()
    } else if (k === 'Delete') {
      doDelete()
    }
    return
  }

  if (/^\d$/.test(k)) typeDigit(k)
  else if (k === 'Backspace') doBackspace()
  else if (k === 'Delete') doDelete()
  else if (k === 'ArrowLeft') moveCursorLeft()
  else if (k === 'ArrowRight') moveCursorRight()
  else if (k === 'ArrowUp') adjustField(1)
  else if (k === 'ArrowDown') adjustField(-1)
}

function typeDigit(d: string) {
  const seg = segments.value[activeSegIdx.value]
  if (!seg || !isEdit(seg)) return

  // Smart auto-advance: if first digit can't start a valid 2-digit value,
  // pad with leading zero and advance (e.g. month max=12, digit '3' → '03').
  // For day, use the live dayMax() so Feb-aware limit is respected.
  if (activeCursorPos.value === 0 && seg.width === 2) {
    const effectiveMax = seg.type === 'day' ? dayMax() : seg.max
    if (parseInt(d, 10) > Math.floor(effectiveMax / 10)) {
      seg.chars = ['0', d]
      advanceCursor()
      tryEmit()
      return
    }
  }

  seg.chars[activeCursorPos.value] = d

  if (activeCursorPos.value === seg.width - 1) {
    const val = getVal(seg)
    if (val !== null) {
      const max = seg.type === 'day' ? dayMax() : seg.max
      if (val > max) setVal(seg, max)
      else if (val < seg.min) setVal(seg, seg.min)
    }
    advanceCursor()
  } else {
    activeCursorPos.value++
  }

  tryEmit()
}

function advanceCursor() {
  const cur = editIdxs.value.indexOf(activeSegIdx.value)
  if (cur < editIdxs.value.length - 1) {
    activeSegIdx.value = editIdxs.value[cur + 1]!
    activeCursorPos.value = 0
  } else {
    const seg = segments.value[activeSegIdx.value]
    if (seg && isEdit(seg)) activeCursorPos.value = seg.width - 1
  }
}

function doBackspace() {
  const seg = segments.value[activeSegIdx.value]
  if (!seg) return

  if (isAmpm(seg)) {
    seg.value = null
    moveCursorLeft()
    tryEmit()
    return
  }

  if (!isEdit(seg)) return
  seg.chars[activeCursorPos.value] = '_'
  if (activeCursorPos.value > 0) {
    activeCursorPos.value--
  } else {
    const cur = editIdxs.value.indexOf(activeSegIdx.value)
    if (cur > 0) {
      const prevIdx = editIdxs.value[cur - 1]!
      activeSegIdx.value = prevIdx
      const prev = segments.value[prevIdx]
      if (prev && isEdit(prev)) activeCursorPos.value = prev.width - 1
      else activeCursorPos.value = 0
    }
  }
  tryEmit()
}

function doDelete() {
  const seg = segments.value[activeSegIdx.value]
  if (!seg) return

  if (isAmpm(seg)) {
    seg.value = null
    tryEmit()
    return
  }

  if (!isEdit(seg)) return
  seg.chars = Array<string>(seg.width).fill('_')
  activeCursorPos.value = 0
  tryEmit()
}

function moveCursorLeft() {
  const seg = segments.value[activeSegIdx.value]
  const canMoveWithin = seg && isEdit(seg) && activeCursorPos.value > 0
  if (canMoveWithin) {
    activeCursorPos.value--
  } else {
    const cur = editIdxs.value.indexOf(activeSegIdx.value)
    if (cur > 0) {
      const prevIdx = editIdxs.value[cur - 1]!
      activeSegIdx.value = prevIdx
      const prev = segments.value[prevIdx]
      activeCursorPos.value = prev && isEdit(prev) ? prev.width - 1 : 0
    }
  }
}

function moveCursorRight() {
  const seg = segments.value[activeSegIdx.value]
  const canMoveWithin = seg && isEdit(seg) && activeCursorPos.value < seg.width - 1
  if (canMoveWithin) {
    activeCursorPos.value++
  } else {
    const cur = editIdxs.value.indexOf(activeSegIdx.value)
    if (cur < editIdxs.value.length - 1) {
      activeSegIdx.value = editIdxs.value[cur + 1]!
      activeCursorPos.value = 0
    }
  }
}

function adjustField(delta: number) {
  const seg = segments.value[activeSegIdx.value]
  if (!seg) return

  if (isAmpm(seg)) {
    seg.value = seg.value === 'AM' ? 'PM' : 'AM'
    tryEmit()
    return
  }

  if (!isEdit(seg)) return
  const max = seg.type === 'day' ? dayMax() : seg.max
  const raw = parseInt(seg.chars.join('').replace(/_/g, '0'), 10)
  let val = (isNaN(raw) ? 0 : raw) + delta
  if (val > max) val = seg.min
  if (val < seg.min) val = max
  setVal(seg, val)
  tryEmit()
}

// ---------------------------------------------------------------------------
// Lifecycle / watchers
// ---------------------------------------------------------------------------

onMounted(buildSegments)

watch(() => props.type, buildSegments)
watch(() => props.dateFormat, buildSegments)
watch(() => props.placeholder, buildSegments)

watch(
  () => props.modelValue,
  (v) => {
    if (_skipWatch) {
      _skipWatch = false
      return
    }
    if (v instanceof Date) syncFromDate(v)
    else {
      for (const seg of segments.value) {
        if (isEdit(seg)) seg.chars = Array<string>(seg.width).fill('_')
        else if (isAmpm(seg)) seg.value = null
      }
    }
  },
)

// ---------------------------------------------------------------------------
// Computed
// ---------------------------------------------------------------------------

const ariaValue = computed(() => {
  const parts: string[] = []
  for (const seg of segments.value) {
    if (isEdit(seg)) parts.push(getVal(seg) !== null ? seg.chars.join('') : '?')
    else if (isAmpm(seg)) parts.push(seg.value ?? '?')
  }
  return parts.join(' ')
})

const ariaLabel = computed(() => {
  const labels: Record<string, string> = { date: 'Date', time: 'Time', datetime: 'Date and time' }
  return `${labels[derivedType.value]}: ${ariaValue.value}`
})
</script>

<template>
  <div
    class="dt"
    :class="{ focused }"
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
</style>
