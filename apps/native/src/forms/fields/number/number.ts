import type { FieldProps, Held } from '../check/fieldProps'
import type { SheetValueProps } from '../tapped/sheet/sheet'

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

/** Whole numbers only. */
export type StepNumberProps = Shared &
  SheetValueProps<number> & {
    /** How much minus and plus change the number by. */
    step: number
    /** Stands right behind the number. */
    unit?: string
  }

type Shared = FieldProps<number | undefined> &
  Held<number | undefined> & {
    max: number
    min: number
  }
