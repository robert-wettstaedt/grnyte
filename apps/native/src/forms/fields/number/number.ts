import type { FieldProps } from '../check/fieldProps'

export type NumberFieldProps = PlainNumberProps | StepNumberProps

export type PlainNumberProps = Shared & {
  /** How many digits after the decimal sign. */
  decimals?: number
  /** What applies while the field is empty. */
  placeholder?: string
  step?: undefined
  /** As `TextField`'s: another version writes its `value` into the field. */
  version?: string
}

/** Minus and plus at the end of a row, over a whole-number range. */
export type StepButtonsProps = {
  /** What minus and plus do, for TalkBack. iOS names them itself. */
  down?: string
  label: string
  max: number
  min: number
  name: string
  onChange: (value: number) => void
  /** The value as a screen reader says it. */
  spoken: string
  step?: number
  up?: string
  value: number
}

/** In whole numbers only, as the system's stepper counts. */
export type StepNumberProps = Shared & {
  /** How much minus and plus change the number by. */
  step: number
  /** Stands right behind the number. */
  unit?: string
}

/** `value` is written into the field once. A form that fills it in later gives the field a new `key`. */
type Shared = FieldProps<number | undefined> & {
  max: number
  min: number
}
