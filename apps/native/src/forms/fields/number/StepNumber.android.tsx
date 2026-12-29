import { BasicTextField, Text, useNativeState, type TextFieldRef } from '@expo/ui/jetpack-compose'
import { padding, semantics, testID, weight, width } from '@expo/ui/jetpack-compose/modifiers'
import { useWindowDimensions } from 'react-native'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'
import { FieldRow } from '../tapped/FieldRow.android'
import type { StepNumberProps } from './number'
import { middleOf, numberText } from './numberText'
import { StepButtons } from './StepButtons.android'
import { useNumber } from './useNumber'

/** As `StepNumber.tsx`: a bare field in a row, because the label of Material's own pushes the number off the buttons' line. */
export function StepNumber(props: StepNumberProps) {
  const { label, max, min, name, step, unit, value } = props
  const text = useNativeState(numberText(value, getLocale()))
  const { fontScale, width: room } = useWindowDimensions()
  // The longest label, "Luftfeuchtigkeit", beside a number of three signs, or a word would break.
  const below = fontScale > LARGE_TEXT || room < 180 + 150 * fontScale
  const { failed, focus, note, onFocusChange, onTextChange, ref, setNumber } = useNumber<TextFieldRef>(props, text)
  const colors = useTheme()
  const signs = Math.max(`${min}`.length, `${max}`.length)
  return (
    <FieldRow below={below} failed={failed} label={label} name={name} note={note} onLabelPress={focus}>
      <BasicTextField
        cursorColor={colors.tint}
        keyboardOptions={{ imeAction: 'done', keyboardType: 'number' }}
        modifiers={[
          below ? weight(1) : width(signs * 11 * fontScale),
          semantics({ contentDescription: label }),
          testID(name),
        ]}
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
