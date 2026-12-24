import type { Ref, RefObject } from 'react'
import type { Refusal } from '../../../auth/api'

/** What each kind tells the keyboard and the system's autofill. A password kind also hides its text. */
export type FieldKind = 'code' | 'email' | 'newPassword' | 'password' | 'text' | 'username'

export const isSecret = (kind: FieldKind) => kind === 'newPassword' || kind === 'password'

/** What takes the focus from the return key. */
export type FieldRef = { focus: () => void }

/** One line of text in a form. */
export type TextFieldProps = {
  /** Takes the focus when its page opens: for a page with one thing to type. */
  autoFocus?: boolean
  /** A rule the text can break, told once the field is left. An existing password and an email have none. */
  check?: (value: string) => Refusal | undefined
  hint?: string
  /** `text` unless given. */
  kind?: FieldKind
  label: string
  /** The field's name in the app API, which a refusal's `field` carries. */
  name: string
  /** The field the return key moves on to. Without one the key submits. */
  next?: RefObject<FieldRef | null>
  onChangeText: (text: string) => void
  /** The return key. */
  onSubmit?: () => void
  /** Marks the field as optional. A field without it is required, in every form of both apps. */
  optional?: boolean
  placeholder?: string
  ref?: Ref<FieldRef>
  /** The text it holds. Only the first one is written to it: text written back by a slow JS thread drops keys. */
  value: string
}
