import { TextField as SwiftField, Text, useNativeState, VStack, type TextFieldRef } from '@expo/ui/swift-ui'
import {
  accessibilityHidden,
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  contentShape,
  font,
  foregroundStyle,
  frame,
  listRowInsets,
  onTapGesture,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import { useWindowDimensions } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import type { TextFieldProps } from './fieldNote'
import { useField } from './useField'

const NO_INSETS = { bottom: 0, leading: 0, top: 0, trailing: 0 }

/** A row of the form's group: the small label, the text below it and its note. A tap anywhere on it starts typing. */
export function TextField(props: TextFieldProps) {
  const { label, name, onChangeText, placeholder, value } = props
  const colors = useTheme()
  const text = useNativeState(value)
  const { failed, focus, missed, note, onFocusChange, ref } = useField<TextFieldRef>(props)
  // On a phone in landscape the keyboard starts right below the text, so an error stands beside the label.
  const beside = useWindowDimensions().height < 500 && failed
  return (
    <VStack
      alignment="leading"
      modifiers={[
        frame({ alignment: 'leading', maxWidth: Infinity }),
        // The row's own insets would take no tap.
        padding({ horizontal: 16, vertical: 12 }),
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
      <SwiftField
        key={missed}
        modifiers={[
          accessibilityIdentifier(name),
          accessibilityLabel(beside ? `${label}, ${note}` : label),
          // Always there: with a modifier that comes and goes SwiftUI makes a new field, and typing loses the keyboard.
          accessibilityHint(beside ? '' : (note ?? '')),
        ]}
        onFocusChange={onFocusChange}
        onTextChange={onChangeText}
        placeholder={placeholder}
        ref={ref}
        text={text}
      />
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
