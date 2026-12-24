import { BasicTextField, Text, useNativeState, type TextFieldRef } from '@expo/ui/jetpack-compose'
import { padding, semantics, testID, weight } from '@expo/ui/jetpack-compose/modifiers'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { useTheme } from '../../../theme/useTheme'
import { FieldRow } from '../tapped/FieldRow.android'
import type { StepNumberProps } from './number'
import { middleOf, numberText } from './numberText'
import { StepButtons } from './StepButtons.android'
import { useNumber } from './useNumber'

/** As `StepNumber.tsx`: a bare field in a row, because the label of Material's own pushes the number off the buttons' line. */
export function StepNumber(props: StepNumberProps) {
  const { label, max, min, name, step, unit, value } = props
  const text = useNativeState(numberText(value, getLocale()))
  const { failed, focus, note, onFocusChange, onTextChange, ref, setNumber } = useNumber<TextFieldRef>(props, text)
  const colors = useTheme()
  return (
    <FieldRow failed={failed} label={label} name={name} note={note} onLabelPress={focus}>
      <BasicTextField
        cursorColor={colors.tint}
        keyboardOptions={{ imeAction: 'done', keyboardType: 'number' }}
        modifiers={[weight(1), semantics({ contentDescription: label }), testID(name)]}
        onFocusChanged={onFocusChange}
        onValueChange={onTextChange}
        ref={ref}
        singleLine
        textStyle={{ color: colors.text, fontSize: 16, textAlign: 'right' }}
        value={text}
      />
      <Text color={colors.muted} modifiers={[padding(0, 0, 8, 0)]} style={{ typography: 'bodyLarge' }}>
        {unit ?? ''}
      </Text>
      <StepButtons
        down={m.ascents_form_conditionDown({ label })}
        label={label}
        max={max}
        min={min}
        name={name}
        onChange={setNumber}
        spoken={value == null ? '' : `${numberText(value, getLocale())} ${unit ?? ''}`.trim()}
        step={step}
        up={m.ascents_form_conditionUp({ label })}
        value={value ?? middleOf({ max, min, step })}
      />
    </FieldRow>
  )
}
