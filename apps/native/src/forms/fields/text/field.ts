import type { Ref, RefObject } from 'react'
import type { Refusal } from '../../../auth/api'
import type { FieldProps } from '../check/fieldProps'

/** What each kind tells the keyboard and the system's autofill. A password kind also hides its text. */
export type FieldKind =
  'code' | 'decimal' | 'email' | 'newPassword' | 'number' | 'password' | 'signed' | 'text' | 'username'

export const isSecret = (kind: FieldKind) => kind === 'newPassword' || kind === 'password'

/** What takes the focus from the return key. */
export type FieldRef = { focus: () => void }

/** Text in a form, one line of it unless `multiline`. */
export type TextFieldProps = Omit<FieldProps<string>, 'onChange'> & {
  /** Takes the focus when its page opens: for a page with one thing to type. */
  autoFocus?: boolean
  /** A rule the text can break, told once the field is left. An existing password and an email have none. */
  check?: (value: string) => Refusal | undefined
  /** `text` unless given. */
  kind?: FieldKind
  /** Several lines: the field grows with its text, and the return key starts a new line. For the kind `text` only. */
  multiline?: boolean
  /** The field the return key moves on to. Without one the key submits. Without effect when `multiline`, as `onSubmit`. */
  next?: RefObject<FieldRef | null>
  onChangeText: (text: string) => void
  /** The return key. */
  onSubmit?: () => void
  placeholder?: string
  ref?: Ref<FieldRef>
  /** How the text reads once the field is left. */
  tidy?: (text: string) => string
  /** The text it holds. Only the first one is written to it: text written back by a slow JS thread drops keys. */
  value: string
}
