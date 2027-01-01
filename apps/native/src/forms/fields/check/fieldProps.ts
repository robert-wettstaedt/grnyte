import { m } from '../../../paraglide/messages'

/** What every field of a form takes, beside its value. */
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
}

/** A field's value, or that it is not read yet: an empty value is one too. Intersected last, as `Omit` and `Pick` untie it. */
export type Held<Value> = { value: Value; waiting?: false } | { value?: undefined; waiting: true }

/** A field's value out of its form's. Without those the field waits. */
export const heldOf = <From, Value>(from: From | undefined, read: (from: From) => Value): Held<Value> =>
  from === undefined ? { waiting: true } : { value: read(from) }

/** An optional field in a conflict: empty is then one of two versions, and says so. */
export const emptyVersionOf = ({ conflicting, optional }: Pick<FieldProps<unknown>, 'conflicting' | 'optional'>) =>
  conflicting && optional ? m.form_none() : undefined
