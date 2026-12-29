import { m } from '../../../paraglide/messages'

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

/** An optional field in a conflict: empty is then one of two versions, and says so. */
export const emptyVersionOf = ({ optional, version }: { optional?: boolean; version?: string }) =>
  optional && version != null ? m.form_none() : undefined
