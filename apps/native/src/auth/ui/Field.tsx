import { useState, type ComponentRef, type Ref, type RefObject } from 'react'
import { Platform, Pressable, Text, TextInput, View, type TextInputProps } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { Refusal } from '../api'
import { message } from '../message'

/** What each kind of field tells the keyboard and the platform's autofill, and the example an empty one shows. */
const KINDS = {
  code: {
    autoComplete: 'one-time-code',
    inputMode: 'numeric',
    placeholder: '12345678',
    textContentType: 'oneTimeCode',
  },
  email: {
    autoCapitalize: 'none',
    autoComplete: 'email',
    autoCorrect: false,
    inputMode: 'email',
    placeholder: 'you@example.com',
    textContentType: 'emailAddress',
  },
  newPassword: {
    autoCapitalize: 'none',
    autoComplete: 'new-password',
    autoCorrect: false,
    textContentType: 'newPassword',
  },
  password: {
    autoCapitalize: 'none',
    autoComplete: 'current-password',
    autoCorrect: false,
    textContentType: 'password',
  },
  username: { autoCapitalize: 'none', autoComplete: 'username-new', autoCorrect: false, textContentType: 'username' },
} satisfies Record<string, TextInputProps>

// A code reads digit by digit, as on the web: monospace, larger, spaced out and centred.
const CODE_TYPE = {
  fontFamily: Platform.select({ default: 'monospace', ios: 'Menlo' }),
  fontSize: 24,
  letterSpacing: 6,
  textAlign: 'center',
} as const

/** A labelled text field. A refusal naming `name` shows under it in place of the hint. */
export function Field({
  hint,
  kind,
  label,
  name,
  next,
  onChangeText,
  onSubmit,
  ref,
  refusal,
  value,
  ...input
}: {
  hint?: string
  kind: keyof typeof KINDS
  label: string
  /** The field's name in the app API, which a refusal's `field` carries. */
  name: string
  /** The field the keyboard's return key moves on to. Without one the key submits. */
  next?: RefObject<ComponentRef<typeof TextInput> | null>
  onChangeText: (text: string) => void
  /** The keyboard's return key, with the field's text: state may not hold the last keys yet. */
  onSubmit?: (text: string) => void
  ref?: Ref<ComponentRef<typeof TextInput>>
  refusal?: Refusal
  value: string
} & Pick<TextInputProps, 'autoFocus' | 'placeholder'>) {
  const colors = useTheme()
  const [shown, setShown] = useState(false)
  // Uncontrolled: a slow JS thread writing text back drops typed characters, and empties a secure field.
  const [initial] = useState(value)
  const secret = kind === 'password' || kind === 'newPassword'
  const error = refusal?.field === name ? message(refusal) : undefined
  const note = error ?? hint
  return (
    <View style={{ gap: 6 }}>
      <Text nativeID={`${name}-label`} style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>
        {label}
      </Text>
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.surface,
          borderColor: error == null ? colors.border : colors.error,
          borderRadius: 12,
          borderWidth: 1,
          flexDirection: 'row',
        }}
      >
        <TextInput
          accessibilityHint={note}
          accessibilityLabel={label}
          // Android reads a filled field's text in place of its label, so the label is tied to it as well.
          accessibilityLabelledBy={`${name}-label`}
          onChangeText={onChangeText}
          onSubmitEditing={(event) => (next == null ? onSubmit?.(event.nativeEvent.text) : next.current?.focus())}
          placeholderTextColor={colors.muted}
          ref={ref}
          returnKeyType={next == null ? 'go' : 'next'}
          secureTextEntry={secret && !shown}
          style={[
            {
              color: colors.text,
              flex: 1,
              fontSize: 17,
              // iOS reuses the code's field for the next page and keeps its spacing unless told otherwise.
              letterSpacing: 0,
              minHeight: 48,
              paddingHorizontal: 14,
              paddingVertical: 10,
            },
            kind === 'code' && CODE_TYPE,
          ]}
          // Moving on keeps the keyboard open: the default closes it first.
          submitBehavior={next == null ? 'blurAndSubmit' : 'submit'}
          testID={name}
          {...(kind === 'code' ? { value } : { defaultValue: initial })}
          placeholder={secret ? m.auth_passwordPlaceholder() : undefined}
          {...KINDS[kind]}
          {...input}
        />
        {secret && (
          <Pressable
            accessibilityRole="button"
            onPress={() => setShown(!shown)}
            style={{ justifyContent: 'center', minHeight: 48, minWidth: 48, paddingHorizontal: 14 }}
            testID={`${name}-show`}
          >
            <Text style={{ color: colors.tint, fontSize: 15, fontWeight: '600' }}>
              {shown ? m.auth_passwordHide() : m.auth_passwordShow()}
            </Text>
          </Pressable>
        )}
      </View>
      {note != null && (
        <Text
          accessibilityLiveRegion={error == null ? 'none' : 'polite'}
          style={{ color: error == null ? colors.muted : colors.error, fontSize: 13 }}
          testID={`${name}-note`}
        >
          {note}
        </Text>
      )}
    </View>
  )
}
