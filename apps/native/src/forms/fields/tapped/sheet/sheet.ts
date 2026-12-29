import type { ReactNode } from 'react'
import { m } from '../../../../paraglide/messages'
import type { FieldProps } from '../../check/fieldProps'

export type SheetFieldProps<Value> = SheetValueProps<Value> & {
  /** The value as the row shows it, where that is not `spoken`. */
  children?: ReactNode
  onOpen?: () => void
  /** What the sheet holds. Every change counts at once. */
  picker: (onPick: (value: undefined | Value) => void) => ReactNode
  /** As `FieldRow`'s. */
  room?: string
  /** The value as a screen reader says it. */
  spoken: string
}

export type SheetValueProps<Value> = FieldProps<undefined | Value> & {
  /** Someone else changed it too: an empty value is then one of two versions, and not an invitation to add one. */
  conflicting?: boolean
}

/** Minus and plus with the value between them, over a whole-number range. */
export type StepValueProps = {
  children: ReactNode
  /** What minus and plus do, for a screen reader. */
  down: string
  /** What the first press gives while there is no value: `min` without it. */
  first?: number
  max: number
  min: number
  name: string
  onChange: (value: number) => void
  /** The value as a screen reader says it. */
  spoken: string
  step?: number
  up: string
  value: number | undefined
}

/** What the row says while the field is empty. */
export const emptyWord = (conflicting = false) => (conflicting ? m.form_none() : m.common_add())
