import {
  autocorrectionDisabled,
  font,
  kerning,
  keyboardType,
  multilineTextAlignment,
  textContentType,
  textInputAutocapitalization,
} from '@expo/ui/swift-ui/modifiers'
import type { FieldKind } from './field'

const AS_TYPED = [textInputAutocapitalization('never'), autocorrectionDisabled()]

/** What each kind tells the keyboard and autofill. An email is a user name, so a password manager fills the pair. */
export const KINDS: Record<FieldKind, ReturnType<typeof keyboardType>[]> = {
  // As the web's code field: large, spaced digits in the middle, which read as a code and compare well with the mail.
  code: [
    keyboardType('numeric'),
    textContentType('oneTimeCode'),
    font({ design: 'monospaced', textStyle: 'title2' }),
    kerning(6),
    multilineTextAlignment('center'),
  ],
  decimal: [keyboardType('decimal-pad')],
  email: [keyboardType('email-address'), textContentType('username'), ...AS_TYPED],
  // Of a place or a route: correction would swap a rare name for a word it knows. Only this keyboard is without the spell
  // checker, which selects a whole unknown name at a tap. A German one keeps its umlauts.
  name: [keyboardType('ascii-capable'), textInputAutocapitalization('words'), autocorrectionDisabled()],
  // A shown password is a plain field, which would correct it.
  newPassword: [textContentType('newPassword'), ...AS_TYPED],
  number: [keyboardType('numeric')],
  password: [textContentType('password'), ...AS_TYPED],
  // The number pads have no minus.
  signed: [keyboardType('numbers-and-punctuation'), autocorrectionDisabled()],
  text: [],
  username: [textContentType('username'), ...AS_TYPED],
}
