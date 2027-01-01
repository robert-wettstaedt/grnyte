import type { Ref, RefObject } from 'react'
import type { Refusal } from '../../../auth/api'
import { emptyVersionOf, type FieldProps, type Held } from '../check/fieldProps'

/** What each kind tells the keyboard and the system's autofill. A password kind also hides its text. */
export type FieldKind =
  'code' | 'decimal' | 'email' | 'name' | 'newPassword' | 'number' | 'password' | 'signed' | 'text' | 'username'

export const isSecret = (kind: FieldKind) => kind === 'newPassword' || kind === 'password'

/** Who gets a cross: an optional text that is neither hidden nor set in large digits. */
export const isClearable = ({ kind = 'text', optional = false }: TextFieldProps) =>
  optional && kind !== 'code' && !isSecret(kind)

/** What the empty field reads. */
export const promptOf = (props: TextFieldProps) =>
  props.waiting ? undefined : (emptyVersionOf(props) ?? props.placeholder)

/** What takes the focus from the return key. */
export type FieldRef = { focus: () => void }

/** One line of text in a form. Only the first `value` of a `version` is written to it: text written back by a slow JS thread
 *  drops keys. */
export type TextFieldProps = Omit<FieldProps<string>, 'onChange'> & {
  /** Takes the focus when its page opens: for a page with one thing to type. */
  autoFocus?: boolean
  /** A rule the text can break, told once the field is left. An existing password and an email have none. */
  check?: (value: string) => Refusal | undefined
  /** `text` unless given. */
  kind?: FieldKind
  /** The field the return key moves on to. Without one the key submits. */
  next?: RefObject<FieldRef | null>
  onChangeText: (text: string) => void
  /** The return key. */
  onSubmit?: () => void
  placeholder?: string
  ref?: Ref<FieldRef>
  /** How the text reads once the field is left. */
  tidy?: (text: string) => string
  /** Another version, such as someone else's or one that was taken over, writes its `value` into the field: the text fades over to it. */
  version?: string
} & Held<string>
