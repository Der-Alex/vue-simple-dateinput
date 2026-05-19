export type FieldType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second'

export interface EditSeg {
  type: FieldType
  chars: string[] // '_' is the internal "empty" sentinel
  placeholder: string // char shown per position when chars[i] === '_'
  width: number
  min: number
  max: number
  is12h?: boolean // true when built from h/hh tokens (12-hour clock)
}

export interface AmpmSeg {
  type: 'ampm'
  value: 'AM' | 'PM' | null // null = not yet entered
  placeholder: string // char shown (×2) when value === null
  uppercase: boolean // A token → 'AM'/'PM', a token → 'am'/'pm'
}

export interface LitSeg {
  type: 'literal'
  value: string
  gap?: boolean
}

export type Seg = EditSeg | AmpmSeg | LitSeg

export interface DateTimeInputProps {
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
  /** Show the clear button. Defaults to true when omitted. */
  clearable?: boolean
  clearLabel?: string
  keepClearSpace?: boolean
}
