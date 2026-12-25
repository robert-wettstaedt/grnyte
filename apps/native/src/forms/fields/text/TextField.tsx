import {
  Button,
  HStack,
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
  buttonStyle,
  contentShape,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  labelStyle,
  lineLimit,
  listRowInsets,
  onSubmit,
  onTapGesture,
  padding,
  shapes,
  submitLabel,
} from '@expo/ui/swift-ui/modifiers'
import { useEffect, useEffectEvent, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { useMargin } from '../group/useMargin'
import { isSecret, type TextFieldProps } from './field'
import { KINDS } from './kinds'
import { useCaretInSight } from './lines/useCaretInSight'
import { useLineRange } from './lines/useLineRange'
import { useField } from './useField'
import { useReveal } from './useReveal'

const NO_INSETS = { bottom: 0, leading: 0, top: 0, trailing: 0 }

/** A row of the form's group: the small label, the text below it and its note. A tap anywhere on it starts typing. */
export function TextField(props: TextFieldProps) {
  const { kind = 'text', label, multiline = false, name, placeholder, value } = props
  const colors = useTheme()
  const text = useNativeState(value)
  const field = useField<SecureFieldRef>(props, text)
  const { failed, focus, missed, note, onChangeText, ref, submit } = field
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
  // On a phone in landscape the keyboard starts right below the text, so an error stands beside the label.
  const { fontScale, height } = useWindowDimensions()
  const beside = height < 500 && failed
  const lines = useLineRange(3)
  const showCaret = useCaretInSight(multiline && focused)
  const Field = secret && !shown ? SecureField : SwiftField
  return (
    <VStack
      alignment="leading"
      modifiers={[
        frame({ alignment: 'leading', maxWidth: Infinity }),
        // The row's own insets would take no tap.
        padding({ horizontal: useMargin(), vertical: 12 }),
        contentShape(shapes.rectangle()),
        onTapGesture(focus),
        listRowInsets(NO_INSETS),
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
          {...(multiline && { axis: 'vertical' })}
          autoFocus={swapping || (props.autoFocus && !swapped)}
          key={`${missed}${shown}`}
          modifiers={[
            accessibilityIdentifier(name),
            accessibilityLabel(beside ? `${label}, ${note}` : label),
            // Always there: with a modifier that comes and goes SwiftUI makes a new field, and typing loses the keyboard.
            accessibilityHint(beside ? '' : (note ?? '')),
            ...(multiline
              ? [lineLimit(lines)]
              : [
                  submitLabel(props.next != null ? 'next' : props.onSubmit != null ? 'go' : 'return'),
                  onSubmit(() => submit()),
                ]),
            ...KINDS[kind],
          ]}
          onFocusChange={onFocusChange}
          onTextChange={(now) => {
            onChangeText(now)
            if (multiline) showCaret()
          }}
          placeholder={placeholder}
          // A callback: the two fields' refs differ, and both can take the focus.
          ref={(native: null | SecureFieldRef) => void (ref.current = native)}
          text={text}
        >
          {/* Large example digits in a placeholder's usual tone read as a code that is already there. */}
          {kind === 'code' && (
            <SwiftField.Placeholder>
              <Text modifiers={[foregroundStyle({ style: 'secondary', type: 'hierarchical' })]}>{placeholder}</Text>
            </SwiftField.Placeholder>
          )}
        </Field>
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
