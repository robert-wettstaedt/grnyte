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
import { getLocale } from '../../../paraglide/runtime'
import { useTheme } from '../../../theme/useTheme'
import { FieldRow } from '../tapped/FieldRow'
import { KINDS } from '../text/kinds'
import type { StepNumberProps } from './number'
import { middleOf, numberText } from './numberText'
import { StepButtons } from './StepButtons'
import { useNumber } from './useNumber'

/** A number to type, with the system's stepper. */
export function StepNumber(props: StepNumberProps) {
  const { label, max, min, name, step, unit, value } = props
  const colors = useTheme()
  const text = useNativeState(numberText(value, getLocale()))
  const { failed, focus, missed, note, onFocusChange, onTextChange, ref, setNumber } = useNumber<TextFieldRef>(
    props,
    text,
  )
  return (
    <FieldRow failed={failed} label={label} name={name} note={note} onLabelPress={focus}>
      <TextField
        key={missed}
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
