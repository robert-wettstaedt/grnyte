import {
  Button,
  HStack,
  Image,
  SecureField,
  TextField as SwiftField,
  Text,
  useNativeState,
  VStack,
  type SecureFieldRef,
} from '@expo/ui/swift-ui'
import {
  accessibilityHidden,
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  contentShape,
  disabled,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  id,
  labelStyle,
  listRowInsets,
  onSubmit,
  onTapGesture,
  opacity,
  padding,
  shapes,
  submitLabel,
} from '@expo/ui/swift-ui/modifiers'
import { useEffect, useEffectEvent, useState } from 'react'
import { PlatformColor, useWindowDimensions } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { IN, OUT } from '../fade/durations'
import { ROW_INSET } from '../group/useMargin'
import { isClearable, isSecret, promptOf, type TextFieldProps } from './field'
import { KINDS } from './kinds'
import { useField } from './typing/useField'
import { useReveal } from './useReveal'

/** `muted`, as the system's own color: SwiftUI keeps a prompt's old color when only the theme changes. */
const NONE_COLOR = PlatformColor('secondaryLabel')

const NO_INSETS = { bottom: 0, leading: 0, top: 0, trailing: 0 }

/** A row of the form's group: the small label, the text below it and its note. A tap anywhere on it starts typing. */
export function TextField(props: TextFieldProps) {
  const { kind = 'text', label, name, value = '', waiting = false } = props
  const placeholder = promptOf(props)
  const colors = useTheme()
  const text = useNativeState(value)
  const field = useField<SecureFieldRef>(props, text)
  const { clear, duration, failed, focus, hidden, note, onChangeText, ref, submit } = field
  const secret = isSecret(kind)
  const [shown, setShown] = useReveal()
  // The eye gives the focus from one native field to the other. That is not leaving the field.
  const [focused, setFocused] = useState(false)
  const [swapping, setSwapping] = useState(false)
  // The page's own focus is for its first field only: a swapped one would open a closed keyboard.
  const [swapped, setSwapped] = useState(false)
  // iOS can leave out the change of a key that is typed right before its field is left or swapped.
  const catchUp = useEffectEvent(() => text.value !== value && onChangeText(text.value))
  useEffect(() => void catchUp(), [shown])
  const onFocusChange = (now: boolean) => {
    if (!now) onChangeText(text.value)
    if (!now && swapping) return
    setSwapping(false)
    setFocused(now)
    field.onFocusChange(now)
  }
  // The keyboard can start right below the text, on a phone in landscape and at a form's last field, such as a year:
  // there an error stands beside the label.
  const { fontScale, height } = useWindowDimensions()
  const beside = failed && (height < 500 || kind === 'number')
  const crossed = focused && value !== ''
  const Field = secret && !shown ? SecureField : SwiftField
  return (
    <VStack
      alignment="leading"
      modifiers={[
        frame({ alignment: 'leading', maxWidth: Infinity }),
        // The row's own insets would take no tap.
        padding({ horizontal: ROW_INSET, vertical: 12 }),
        contentShape(shapes.rectangle()),
        onTapGesture(focus),
        disabled(waiting),
        listRowInsets(NO_INSETS),
        id(name),
      ]}
      spacing={2}
    >
      <Text
        modifiers={[
          accessibilityHidden(),
          font({ textStyle: 'footnote' }),
          foregroundStyle(failed ? colors.error : colors.muted),
        ]}
      >
        {label}
        {beside && `\u2002${note}`}
      </Text>
      {/* A hidden password's field is a point lower than a shown one's: the eye would move what stands below. */}
      <HStack modifiers={[frame({ minHeight: Math.ceil(22 * fontScale) })]} spacing={8}>
        <Field
          autoFocus={swapping || (props.autoFocus && !swapped)}
          key={String(shown)}
          modifiers={[
            accessibilityIdentifier(name),
            accessibilityLabel(beside ? `${label}, ${note}` : label),
            // Always there: with a modifier that comes and goes SwiftUI makes a new field, and typing loses the keyboard.
            accessibilityHint(beside ? '' : (note ?? '')),
            submitLabel(props.next != null ? 'next' : props.onSubmit != null ? 'go' : 'return'),
            onSubmit(() => submit()),
            opacity(hidden ? 0 : 1),
            animation(Animation.easeOut({ duration: duration / 1000 }), hidden),
            ...KINDS[kind],
          ]}
          onFocusChange={onFocusChange}
          onTextChange={onChangeText}
          placeholder={placeholder}
          // A callback: the two fields' refs differ, and both can take the focus.
          ref={(native: null | SecureFieldRef) => void (ref.current = native)}
          text={text}
        >
          {/* Large example digits in a placeholder's usual tone read as a code that is already there. A version's "None" is no
              example, and has the tone of a page's row. */}
          {(kind === 'code' || props.conflicting) && (
            <SwiftField.Placeholder>
              <Text
                modifiers={[
                  foregroundStyle(kind === 'code' ? { style: 'secondary', type: 'hierarchical' } : NONE_COLOR),
                ]}
              >
                {placeholder}
              </Text>
            </SwiftField.Placeholder>
          )}
        </Field>
        {/* Its place stays, so that the text keeps its width. */}
        {isClearable(props) && (
          <Button
            modifiers={[
              buttonStyle('plain'),
              padding({ all: -11 }),
              accessibilityLabel(`${m.form_clear()}, ${label}`),
              accessibilityIdentifier(`${name}-clear`),
              accessibilityHidden(!crossed),
              disabled(!crossed),
              opacity(crossed ? 1 : 0),
              animation(Animation.easeOut({ duration: (crossed ? IN : OUT) / 1000 }), crossed),
            ]}
            onPress={clear}
          >
            <Image
              modifiers={[
                frame({ height: 44, width: 44 }),
                contentShape(shapes.rectangle()),
                foregroundStyle({ style: 'tertiary', type: 'hierarchical' }),
              ]}
              systemName="xmark.circle.fill"
            />
          </Button>
        )}
        {secret && (
          <Button
            label={shown ? m.auth_passwordHideLabel() : m.auth_passwordShowLabel()}
            modifiers={[
              buttonStyle('borderless'),
              labelStyle('iconOnly'),
              // In a row the field would take the button's width too.
              fixedSize(),
              foregroundStyle(colors.muted),
              accessibilityIdentifier(`${name}-show`),
            ]}
            onPress={() => {
              setSwapping(focused)
              setSwapped(true)
              setShown(!shown)
            }}
            systemImage={nativeIcon(shown ? 'eye-off' : 'eye') as 'eye'}
          />
        )}
      </HStack>
      {note != null && !beside && (
        <Text
          modifiers={[
            accessibilityIdentifier(`${name}-note`),
            font({ textStyle: 'footnote' }),
            foregroundStyle(failed ? colors.error : colors.muted),
          ]}
        >
          {note}
        </Text>
      )}
    </VStack>
  )
}
