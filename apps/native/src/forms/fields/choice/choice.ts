import type { ReactElement } from 'react'
import type { FieldProps } from '../check/fieldProps'
import type { Option } from './menuOptions'

/** One of a few options that all show at once. */
export type ChoiceFieldProps<Value extends string> = Omit<FieldProps<Value>, 'optional'> & {
  /** Shows in place of the label, which is then only read out. */
  above?: ReactElement
  /** Nothing can be chosen now. */
  disabled?: boolean
  options: readonly Option<Value>[]
  value: Value
}
