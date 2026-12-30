import { m } from '../../../paraglide/messages'

/** What every field of a form takes. */
export type FieldProps<Value> = {
  /** Someone else changed it too: an empty value is then one of two versions, and not an invitation to add one. */
  conflicting?: boolean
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
export const emptyVersionOf = ({ conflicting, optional }: Pick<FieldProps<unknown>, 'conflicting' | 'optional'>) =>
  conflicting && optional ? m.form_none() : undefined
