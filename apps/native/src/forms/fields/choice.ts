/** One of a few options that all show at once. */
export type ChoiceFieldProps<Value extends string> = {
  hint?: string
  label: string
  /** As a text field's: it names the control for tests. */
  name: string
  onChange: (value: Value) => void
  options: readonly { label: string; value: Value }[]
  value: Value
}
