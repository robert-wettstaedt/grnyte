import type { TextFieldKeyboardOptions, TextFieldTextStyle } from '@expo/ui/jetpack-compose'
import type { FieldKind } from './field'

const AS_TYPED = { autoCorrectEnabled: false, capitalization: 'none' } as const

/** What each kind tells the keyboard, and its autofill hint. An email is a user name, so a password manager fills the pair. */
export const KINDS: Record<
  FieldKind,
  { autofill?: string; keyboard: TextFieldKeyboardOptions; style?: TextFieldTextStyle }
> = {
  code: {
    autofill: 'one-time-code',
    keyboard: { keyboardType: 'number' },
    // As the web's code field: large, spaced digits in the middle.
    style: { fontFamily: 'monospace', fontSize: 22, letterSpacing: 6, textAlign: 'center' },
  },
  decimal: { keyboard: { keyboardType: 'decimal' } },
  email: { autofill: 'username', keyboard: { ...AS_TYPED, keyboardType: 'email' } },
  // Of a place or a route. Correction would swap a rare name for a word it knows.
  name: { keyboard: { autoCorrectEnabled: false, capitalization: 'words' } },
  newPassword: { autofill: 'new-password', keyboard: { ...AS_TYPED, keyboardType: 'password' } },
  number: { keyboard: { keyboardType: 'number' } },
  password: { autofill: 'password', keyboard: { ...AS_TYPED, keyboardType: 'password' } },
  signed: { keyboard: { keyboardType: 'decimal' } },
  text: { keyboard: { capitalization: 'sentences' } },
  username: { autofill: 'username-new', keyboard: AS_TYPED },
}
