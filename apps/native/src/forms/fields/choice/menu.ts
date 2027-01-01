import type { FieldProps } from '../check/fieldProps'
import type { Option } from './menuOptions'

export type MenuFieldProps<Value extends string> = FieldProps<undefined | Value> & {
  /** What an optional field calls its empty option, such as "No type". */
  none?: string
  options: readonly Option<Value>[]
  value: undefined | Value
}

/** The options with the empty one first: always where the field is optional, else only until something is chosen. */
export const withNone = <Value extends string>(
  { none, optional, options, value }: MenuFieldProps<Value>,
  choose: string,
): readonly Option<'' | Value>[] =>
  optional || value == null ? [{ label: (optional && none) || choose, value: '' }, ...options] : options
