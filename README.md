# vue-simple-dateinput

A headless-friendly, accessible, segmented date and time input for Vue 3. Instead of a free-text field, it renders each date and time field as an individual, independently navigable character segment — giving users precise keyboard control without the ambiguity of a plain text input.

---

## Contents

- [How it works](#how-it-works)
- [Installation](#installation)
- [Basic usage](#basic-usage)
- [Props](#props)
- [Format tokens](#format-tokens)
- [Keyboard interaction](#keyboard-interaction)
- [Mouse interaction](#mouse-interaction)
- [Emitted events](#emitted-events)
- [Slots](#slots)
- [Styling with CSS variables](#styling-with-css-variables)
- [Accessibility](#accessibility)
- [Examples](#examples)

---

## How it works

The input is broken into **segments**: editable fields (year, month, day, hour, minute, second, AM/PM) and literal separators (`/`, `-`, `:`, space, etc.).

Each editable field is further split into individual character **positions**. The active position is highlighted as a cursor. As you type digits, the cursor advances automatically. When a field is complete, focus jumps to the next field.

The component binds to a `Date` object (or `null`) via `v-model`. It emits a new `Date` whenever all fields are filled in; it emits `null` when any field is cleared.

Internally, the segment structure is derived either from a **custom format string** (e.g. `'DD/MM/YYYY HH:mm:ss'`) or automatically from the browser's **locale** using `Intl.DateTimeFormat`.

---

## Installation

```bash
# npm
npm install vue-simple-dateinput

# pnpm
pnpm add vue-simple-dateinput
```

Register globally or use it directly in your component:

```ts
// main.ts – global registration
import { createApp } from 'vue'
import DateTimeInput from 'vue-simple-dateinput'

const app = createApp(App)
app.component('DateTimeInput', DateTimeInput)
```

```vue
<!-- or locally in a component -->
<script setup lang="ts">
import DateTimeInput from 'vue-simple-dateinput'
</script>
```

---

## Basic usage

```vue
<script setup lang="ts">
import { ref } from 'vue'
import DateTimeInput from 'vue-simple-dateinput'

const date = ref<Date | null>(null)
</script>

<template>
  <DateTimeInput v-model="date" />
</template>
```

This renders a full date-time input whose field order and separators match the user's browser locale.

---

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `modelValue` | `Date \| null \| undefined` | `undefined` | The current value. Use with `v-model`. |
| `type` | `'date' \| 'time' \| 'datetime'` | `'datetime'` | Which fields to show when no `dateFormat` is given. Ignored when `dateFormat` is set. |
| `dateFormat` | `string` | `undefined` | Custom format string. See [format tokens](#format-tokens). When omitted, the layout is derived from `locale` and `type`. |
| `locale` | `string` | browser locale | BCP 47 locale tag (e.g. `'de-DE'`, `'en-US'`). Controls field order and separator in locale-derived mode. |
| `placeholder` | `string` | token letter | Character shown for each unfilled position. Defaults to the first letter of the token (`M`, `D`, `Y`, `h`, …). Pass a single space `' '` for blank placeholders. |
| `clearable` | `boolean` | `true` | Whether to show the clear button when the input has a value. |

### Notes on `modelValue`

- Pass `null` or omit the prop to render an empty input.
- Setting `modelValue` programmatically to a `Date` fills all fields from that date.
- Setting it back to `null` clears all fields.
- For **time-only** inputs (`type="time"`), the emitted `Date` uses the epoch date `1970-01-01` as its date component — only the time values are meaningful.

---

## Format tokens

Use `dateFormat` to control the exact layout. Tokens are case-sensitive where noted.

| Token | Field | Range | Notes |
|---|---|---|---|
| `YYYY` / `yyyy` | Year | 1–9999 | 4-digit year |
| `MM` | Month | 01–12 | Uppercase M only |
| `DD` / `dd` | Day | 01–31 | Clamped to the real maximum for the selected month/year |
| `HH` | Hour (24-h) | 00–23 | |
| `hh` / `h` | Hour (12-h) | 01–12 | Pair with `A` or `a` for AM/PM |
| `mm` | Minute or month | 00–59 / 01–12 | Interpreted as **minute** when an hour token (`HH`, `hh`, `h`) appears anywhere in the format; otherwise as **month** |
| `ss` / `s` | Second | 00–59 | |
| `A` | AM/PM (uppercase) | AM / PM | Displays `AM` / `PM` |
| `a` | AM/PM (lowercase) | am / pm | Displays `am` / `pm` |

Any character in the format string that does not match a token is rendered as a **literal separator** (e.g. `/`, `-`, `:`, `.`, space).

**Examples:**

```
'DD/MM/YYYY'            →  31/12/2025
'MM/DD/YYYY'            →  12/31/2025
'YYYY-MM-DD'            →  2025-12-31
'DD/MM/YYYY HH:mm:ss'   →  31/12/2025 23:59:00
'MM/DD/YYYY h:mm A'     →  12/31/2025 11:59 PM
'HH:mm'                 →  23:59
'hh:mm:ss a'            →  11:59:00 pm
```

---

## Keyboard interaction

The component is fully keyboard-operable. Focus the input with `Tab`, then:

| Key | Action |
|---|---|
| `0`–`9` | Type a digit into the current cursor position. The cursor advances automatically. When the last position of a field is filled and the value is valid, focus moves to the next field. |
| `ArrowLeft` / `ArrowRight` | Move the cursor one position left or right. Crossing a field boundary moves to the adjacent field. |
| `ArrowUp` / `ArrowDown` | Increment or decrement the current field's value by 1. Wraps around at the field's min/max. |
| `Backspace` | Clear the current position and move the cursor one step back. |
| `Delete` | Clear all positions in the current field and reset the cursor to the start of that field. |
| `A` / `P` (on AM/PM field) | Set AM or PM directly. |
| `Ctrl+A` / `⌘A` | Select all fields (visual highlight across the entire input). |
| `Ctrl+C` / `⌘C` | Copy the full displayed value to the clipboard as a formatted string. |
| `Ctrl+V` / `⌘V` | Paste from the clipboard. See [paste behaviour](#paste-behaviour) below. |
| `Tab` | Move focus to the next focusable element (browser default, not intercepted). |

### Smart digit entry

When typing the first digit of a two-character field, the component checks whether it is impossible for that digit to be a valid leading digit. If the digit is already larger than the tens place of the field maximum, it automatically prepends `0` and advances:

- Typing `4` into a month field (max 12) → stored as `04`, cursor advances.
- Typing `1` into a month field → waits for the second digit (`10`, `11`, or `12`).

### AM/PM field

- Type `a` to set AM, `p` to set PM.
- `ArrowUp` / `ArrowDown` toggles between AM and PM.
- `Backspace` clears the value and moves to the previous field.

### Paste behaviour

`Ctrl+V` / `⌘V` reads the clipboard and attempts two strategies in order:

1. **ISO 8601 parse** — `new Date(text)` is tried first. If it produces a valid date, all fields are filled from it.
2. **Digit extraction** — the pasted string's digit sequences are extracted in order and mapped to edit fields left-to-right. This works correctly for locale-formatted dates such as `31/12/2025` pasted into a `DD/MM/YYYY` input, because the digit order matches the segment order.

### Behaviour when all fields are selected (Ctrl+A)

| Next key | Action |
|---|---|
| `Backspace` or `Delete` | Clear all fields |
| Any digit | Clear all fields, then start typing from the first field |
| Any other key | Deselect without changing any values |

---

## Mouse interaction

Click any character position to place the cursor there. The field and position under the click become active immediately.

---

## Emitted events

| Event | Payload | When |
|---|---|---|
| `update:modelValue` | `Date \| null` | Every time any field changes. Emits a `Date` when all fields have a value, `null` otherwise. |

The emitted `Date` is a plain JavaScript `Date` constructed from the entered values in **local time**. It is never UTC-shifted.

---

## Slots

### `#clear`

Replaces the content of the clear button. The button itself (positioning, click handler, `tabindex="-1"`, `mousedown.prevent`) is always rendered by the component — only the inner content is slotted.

```vue
<DateTimeInput v-model="date">
  <template #clear>
    <svg .../>  <!-- your custom icon -->
  </template>
</DateTimeInput>
```

Default content: the character `x`.

The button is only rendered when `clearable` is `true` (the default) **and** at least one field has been filled in.

---

## Styling with CSS variables

The component ships with minimal default styling. Every visual value is exposed as a CSS custom property so you can override it at any scope — globally in your stylesheet, or per-instance via inline style — without writing deep selectors.

```css
/* global override in your stylesheet */
:root {
  --dt-border: 1px solid #d1d5db;
  --dt-border-radius: 6px;
  --dt-font-family: 'Inter', sans-serif;
  --dt-cursor-bg: #6366f1;
  --dt-selected-bg: #6366f1;
  --dt-focus-border-color: #6366f1;
  --dt-focus-shadow: 0 0 0 3px rgba(99, 102, 241, 0.3);
}
```

```vue
<!-- per-instance via inline style -->
<DateTimeInput v-model="date" style="--dt-border-radius: 0; --dt-padding: 4px 10px;" />
```

### Full variable reference

#### Container

| Variable | Default | Description |
|---|---|---|
| `--dt-font-family` | `monospace` | Font family of the entire input |
| `--dt-line-height` | `1.5` | Line height |
| `--dt-padding` | `2px 6px` | Inner padding |
| `--dt-border` | `1px solid #aaa` | Border in resting state |
| `--dt-border-radius` | `3px` | Corner radius |

#### Focus state

| Variable | Default | Description |
|---|---|---|
| `--dt-focus-border-color` | `#0066cc` | Border color when focused |
| `--dt-focus-shadow` | `0 0 0 2px rgba(0, 102, 204, 0.2)` | Box shadow when focused |

#### Separators

| Variable | Default | Description |
|---|---|---|
| `--dt-sep-color` | `#888` | Color of literal separator characters |
| `--dt-gap-margin` | `0 0.3em` | Horizontal margin on the separator between date and time sections |

#### Active cursor

| Variable | Default | Description |
|---|---|---|
| `--dt-cursor-bg` | `#0066cc` | Background of the active character position |
| `--dt-cursor-color` | `#fff` | Text color of the active character position |
| `--dt-cursor-outline` | `1px solid #004499` | Outline on the active character (ensures visibility even for whitespace placeholders) |
| `--dt-segment-radius` | `1px` | Border radius on highlighted segments (cursor and selection) |

#### Select-all state

| Variable | Default | Description |
|---|---|---|
| `--dt-selected-bg` | `#0066cc` | Background of all segments when Ctrl+A is active |
| `--dt-selected-color` | `#fff` | Text color of all segments when Ctrl+A is active |

#### Clear button

| Variable | Default | Description |
|---|---|---|
| `--dt-clear-margin` | `4px` | Left margin between the last segment and the button |
| `--dt-clear-padding` | `0 2px` | Padding inside the button |
| `--dt-clear-color` | `#888` | Button color |
| `--dt-clear-hover-color` | `#333` | Button color on hover |

---

## Accessibility

- The container renders as `role="textbox"` with `tabindex="0"` so it participates in the tab order like a native input.
- `aria-label` is updated reactively and describes both the input type and the current value, e.g. `"Date and time: 2025 12 31 23 59 00"`.
- The clear button has `tabindex="-1"` so it does not interrupt keyboard navigation — it is reachable by mouse or touch but skipped in the tab order.
- `@mousedown.prevent` on the clear button prevents the container from losing focus when the button is clicked, so the `focused` state and visual highlight are preserved throughout the interaction.
- `user-select: none` on the container prevents accidental browser text selection when clicking between segments.

---

## Examples

### Locale-aware date only

```vue
<DateTimeInput v-model="date" type="date" />
```

Renders a date-only input in the browser's locale order (e.g. `MM/DD/YYYY` for `en-US`, `DD.MM.YYYY` for `de-DE`).

### Locale-aware time only

```vue
<DateTimeInput v-model="date" type="time" />
```

Emits a `Date` with `1970-01-01` as the date component. Read hours, minutes, and seconds from `date.getHours()`, `date.getMinutes()`, `date.getSeconds()`.

### Explicit locale

```vue
<DateTimeInput v-model="date" locale="de-DE" type="date" />
```

Forces German field order (`DD.MM.YYYY`) regardless of the user's browser language.

### European 24-hour datetime

```vue
<DateTimeInput v-model="date" date-format="DD/MM/YYYY HH:mm:ss" />
```

### US 12-hour with AM/PM

```vue
<DateTimeInput v-model="date" date-format="MM/DD/YYYY h:mm:ss A" />
```

### Custom placeholder character

```vue
<!-- blank spaces instead of letter hints -->
<DateTimeInput v-model="date" placeholder=" " />

<!-- dashes as placeholder -->
<DateTimeInput v-model="date" date-format="DD/MM/YYYY" placeholder="-" />
```

### Custom clear button icon

```vue
<DateTimeInput v-model="date">
  <template #clear>
    <span aria-hidden="true">✕</span>
  </template>
</DateTimeInput>
```

### Non-clearable

```vue
<DateTimeInput v-model="date" :clearable="false" />
```

### Themed with CSS variables

```vue
<DateTimeInput
  v-model="date"
  style="
    --dt-border: 2px solid #e5e7eb;
    --dt-border-radius: 8px;
    --dt-font-family: 'JetBrains Mono', monospace;
    --dt-padding: 6px 10px;
    --dt-focus-border-color: #10b981;
    --dt-focus-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
    --dt-cursor-bg: #10b981;
    --dt-selected-bg: #10b981;
    --dt-cursor-outline: 1px solid #059669;
  "
/>
```

### Controlled value with external buttons

```vue
<script setup lang="ts">
import { ref } from 'vue'
import DateTimeInput from 'vue-simple-dateinput'

const date = ref<Date | null>(new Date())

function setToNow() {
  date.value = new Date()
}

function reset() {
  date.value = null
}
</script>

<template>
  <DateTimeInput v-model="date" />
  <button @click="setToNow">Now</button>
  <button @click="reset">Clear</button>
</template>
```

Assigning a new `Date` to `date` fills all fields immediately. Assigning `null` clears them.

---

## Development

```sh
pnpm install       # install dependencies
pnpm dev           # start dev server with hot reload
pnpm build         # type-check + build for production
pnpm test:unit     # run unit tests with Vitest
pnpm test:e2e      # run end-to-end tests with Playwright
pnpm lint          # lint and auto-fix with oxlint + eslint
pnpm format        # format source files with Prettier
```
