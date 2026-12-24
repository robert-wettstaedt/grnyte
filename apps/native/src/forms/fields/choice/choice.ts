import type { FieldProps } from '../check/fieldProps'
import type { Option } from './menuOptions'

/** One of a few options that all show at once. */
export type ChoiceFieldProps<Value extends string> = Omit<FieldProps<Value>, 'optional'> & {
  options: readonly Option<Value>[]
}
