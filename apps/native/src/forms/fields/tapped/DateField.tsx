import { Button, DatePicker, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  buttonStyle,
  foregroundStyle,
  labelsHidden,
  labelStyle,
} from '@expo/ui/swift-ui/modifiers'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { useWindowDimensions } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'
import { useCheck } from '../check/useCheck'
import { noonOf, startDay, type DateFieldProps } from './day'
import { FieldRow } from './FieldRow'

/** A day, on the system's compact date picker. That one cannot be empty, so a button stands in for it until then. */
export function DateField(props: DateFieldProps) {
  const { label, max, name, onChange, optional, value } = props
  const colors = useTheme()
  const { failed, note } = useCheck(props)
  // The largest day fills the row.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const hint = accessibilityHint(note ?? '')
  const day = value != null && (
    <DatePicker
      modifiers={[labelsHidden(), accessibilityIdentifier(name), hint]}
      onDateChange={(date) => onChange(localIsoDay(date))}
      range={max == null ? undefined : { end: noonOf(max) }}
      selection={noonOf(value)}
      title={label}
    />
  )
  const clear = value != null && optional && (
    <Button
      label={m.common_clear()}
      modifiers={[
        buttonStyle('borderless'),
        labelStyle(large ? 'titleAndIcon' : 'iconOnly'),
        foregroundStyle(colors.muted),
        accessibilityIdentifier(`${name}-clear`),
      ]}
      onPress={() => onChange(undefined)}
      systemImage="xmark.circle.fill"
    />
  )
  return (
    <FieldRow failed={failed} label={label} name={name} note={note}>
      {value == null && (
        <Button
          label={m.form_choose()}
          modifiers={[
            buttonStyle('borderless'),
            accessibilityIdentifier(name),
            accessibilityLabel(`${label}, ${m.form_choose()}`),
            hint,
          ]}
          onPress={() => onChange(startDay(max))}
        />
      )}
      {large ? (
        <VStack alignment="leading" spacing={12}>
          {day}
          {clear}
        </VStack>
      ) : (
        <>
          {day}
          {clear}
        </>
      )}
    </FieldRow>
  )
}
