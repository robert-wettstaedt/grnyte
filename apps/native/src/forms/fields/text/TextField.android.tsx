import {
  Host,
  Icon,
  IconButton,
  TextField as MaterialField,
  Text,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import { fillMaxWidth, padding, semantics, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { isSecret, type TextFieldProps } from './field'
import { useFieldLook } from './fieldLook.android'
import { KINDS } from './kinds.android'
import { useField } from './useField'
import { useReveal } from './useReveal'

// `@expo/ui` text takes no size from the field around it, so each one names Material's.
/** Material's filled field, with the label and its note inside. */
export function TextField(props: TextFieldProps) {
  const { kind = 'text', label, name, placeholder, value } = props
  const text = useNativeState(value)
  const { failed, note, onChangeText, onFocusChange, ref, submit } = useField<TextFieldRef>(props)
  const { box, colors, faint } = useFieldLook(failed)
  const [focused, setFocused] = useState(false)
  const secret = isSecret(kind)
  const [shown, setShown] = useReveal()
  const { autofill, keyboard, style } = KINDS[kind]
  const { autoFocus } = props
  useEffect(() => {
    if (!autoFocus) return
    // Compose takes a focus only once the field is on screen.
    const focusing = setTimeout(() => void ref.current?.focus().catch(() => undefined), 300)
    return () => clearTimeout(focusing)
  }, [autoFocus, ref])
  return (
    <View style={box}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <MaterialField
          colors={colors}
          isError={failed}
          keyboardActions={{ onGo: submit, onNext: submit }}
          keyboardOptions={{
            ...keyboard,
            imeAction: props.next != null ? 'next' : props.onSubmit != null ? 'go' : 'default',
          }}
          modifiers={[fillMaxWidth(), testID(name), semantics({ contentType: autofill })]}
          onFocusChanged={(now) => {
            setFocused(now)
            onFocusChange(now)
          }}
          onValueChange={onChangeText}
          ref={ref}
          singleLine
          textStyle={style ?? { fontSize: 16 }}
          value={text}
          visualTransformation={secret && !shown ? 'password' : 'none'}
        >
          <MaterialField.Label>
            <Text style={{ typography: focused || value !== '' ? 'bodySmall' : 'bodyLarge' }}>{label}</Text>
          </MaterialField.Label>
          {placeholder != null && (
            <MaterialField.Placeholder>
              {/* Large example digits in the usual tone read as a code that is already there. */}
              <Text
                color={style == null ? undefined : faint}
                modifiers={[fillMaxWidth()]}
                style={style ?? { typography: 'bodyLarge' }}
              >
                {placeholder}
              </Text>
            </MaterialField.Placeholder>
          )}
          {/* The right edge holds one thing: the eye stays, and colour and text mark a failure. */}
          {secret ? (
            <MaterialField.TrailingIcon>
              <IconButton modifiers={[testID(`${name}-show`)]} onClick={() => setShown(!shown)}>
                <Icon
                  contentDescription={shown ? m.auth_passwordHideLabel() : m.auth_passwordShowLabel()}
                  source={nativeIcon(shown ? 'eye-off' : 'eye') as number}
                />
              </IconButton>
            </MaterialField.TrailingIcon>
          ) : (
            // Beside centred text it would push the text aside.
            failed &&
            style == null && (
              <MaterialField.TrailingIcon>
                <Icon source={nativeIcon('circle-alert') as number} />
              </MaterialField.TrailingIcon>
            )
          )}
          {note != null && (
            <MaterialField.SupportingText>
              {/* Material leaves no space below it, where the field's fill ends. */}
              <Text modifiers={[padding(0, 0, 0, 8)]} style={{ typography: 'bodySmall' }}>
                {note}
              </Text>
            </MaterialField.SupportingText>
          )}
        </MaterialField>
      </Host>
    </View>
  )
}
