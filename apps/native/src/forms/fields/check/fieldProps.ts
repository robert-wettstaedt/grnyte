/** What every field of a form takes. */
export type FieldProps<Value> = {
  hint?: string
  label: string
  /** The field's name in the app API, which a refusal's `field` carries. */
  name: string
  onChange: (value: Value) => void
  /** Marks the field as optional. A field without it is required, in every form of both apps. */
  optional?: boolean
  value: Value
}
