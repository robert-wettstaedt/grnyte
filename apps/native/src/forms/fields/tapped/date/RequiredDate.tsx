import { Button, DatePicker } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  buttonStyle,
  labelsHidden,
} from '@expo/ui/swift-ui/modifiers'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { m } from '../../../../paraglide/messages'
import { useCheck } from '../../check/useCheck'
import { FieldRow } from '../FieldRow'
import { noonOf, startDay, type DateFieldProps } from './day'

/** A day, on the system's compact date picker. That one cannot be empty, so a button stands in for it until then. */
export function RequiredDate(props: DateFieldProps) {
  const { label, max, name, onChange, value, waiting } = props
  const { failed, note } = useCheck(props)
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
  return (
    <FieldRow failed={failed} label={label} name={name} note={note} plain={waiting}>
      {value == null && !waiting && (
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
      {day}
    </FieldRow>
  )
}
