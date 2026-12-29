import { Text, TextField, useNativeState, type TextFieldRef } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  fixedSize,
  foregroundStyle,
  monospacedDigit,
  multilineTextAlignment,
} from '@expo/ui/swift-ui/modifiers'
import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { getLocale } from '../../../paraglide/runtime'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'
import { FieldRow } from '../tapped/FieldRow'
import { KINDS } from '../text/kinds'
import type { StepNumberProps } from './number'
import { middleOf, numberText } from './numberText'
import { StepButtons } from './StepButtons'
import { useNumber } from './useNumber'

/** A number to type, with the system's stepper. */
export function StepNumber(props: StepNumberProps) {
  const { label, max, min, name, step, unit, value, version } = props
  const colors = useTheme()
  const text = useNativeState(numberText(value, getLocale()))
  const { fontScale, width } = useWindowDimensions()
  const { left, right } = useSafeAreaInsets()
  // The longest label, "Luftfeuchtigkeit", beside a number of three signs, or the number runs over its unit.
  const below = fontScale > LARGE_TEXT || width - left - right < 208 + 166 * fontScale
  // A turn of the phone rebuilds the row and ends the typing unnoticed, so the field shows the form's number again.
  const shape = { ...props, version: `${version} ${below}` }
  const { failed, focus, note, onFocusChange, onTextChange, ref, setNumber } = useNumber<TextFieldRef>(shape, text)
  return (
    <FieldRow
      below={below}
      failed={failed}
      // The system's stepper starts again at its minimum when the row around it changes its shape.
      key={String(below)}
      label={label}
      name={name}
      note={note}
      onLabelPress={focus}
    >
      <TextField
        modifiers={[
          multilineTextAlignment('trailing'),
          monospacedDigit(),
          ...KINDS[min < 0 ? 'signed' : 'number'],
          accessibilityLabel(label),
          accessibilityHint(note ?? ''),
          accessibilityIdentifier(name),
        ]}
        onFocusChange={onFocusChange}
        onTextChange={onTextChange}
        ref={ref}
        text={text}
      />
      {unit != null && <Text modifiers={[foregroundStyle(colors.muted), fixedSize()]}>{unit}</Text>}
      <StepButtons
        label={label}
        max={max}
        min={min}
        name={name}
        onChange={setNumber}
        spoken={value == null ? '' : `${numberText(value, getLocale())} ${unit ?? ''}`.trim()}
        step={step}
        value={value ?? middleOf({ max, min, step })}
      />
    </FieldRow>
  )
}
