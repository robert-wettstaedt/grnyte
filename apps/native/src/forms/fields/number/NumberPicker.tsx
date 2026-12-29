import { HStack, Text, TextField, useNativeState, type TextFieldRef } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  contentShape,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  monospacedDigit,
  onTapGesture,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import { useState } from 'react'
import { useTheme } from '../../../theme/useTheme'
import { StepValue } from '../tapped/sheet/StepValue'
import { KINDS } from '../text/kinds'
import type { StepNumberProps } from './number'
import { startText, useNumber } from './useNumber'

/** The number between minus and plus, to type as well. */
export function NumberPicker(props: StepNumberProps) {
  const { label, min, name, unit } = props
  const { muted } = useTheme()
  const [field, setField] = useState<null | TextFieldRef>(null)
  const text = useNativeState(startText(props))
  const { onFocusChange, onTextChange, steps } = useNumber(props, text)
  return (
    <StepValue {...steps}>
      <HStack
        modifiers={[
          // The number alone is smaller than a finger, above all the dash of an empty one.
          frame({ maxWidth: Infinity, minHeight: 48 }),
          contentShape(shapes.rectangle()),
          onTapGesture(() => void field?.focus()),
        ]}
        spacing={8}
      >
        <TextField
          modifiers={[
            font({ textStyle: 'largeTitle', weight: 'semibold' }),
            monospacedDigit(),
            fixedSize(),
            ...KINDS[min < 0 ? 'signed' : 'number'],
            accessibilityLabel(label),
            accessibilityIdentifier(`${name}-number`),
          ]}
          onFocusChange={onFocusChange}
          onTextChange={onTextChange}
          placeholder="–"
          ref={setField}
          text={text}
        />
        {unit != null && (
          <Text modifiers={[font({ textStyle: 'title2' }), foregroundStyle(muted), fixedSize()]}>{unit}</Text>
        )}
      </HStack>
    </StepValue>
  )
}
