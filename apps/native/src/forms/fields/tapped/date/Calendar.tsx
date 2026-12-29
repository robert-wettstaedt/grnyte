import { DatePicker } from '@expo/ui/swift-ui'
import { datePickerStyle, labelsHidden } from '@expo/ui/swift-ui/modifiers'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { noonOf } from './day'

export type CalendarProps = { max?: string; onChange: (day: string) => void; value: string }

/** The system's calendar, open. */
export const Calendar = ({ max, onChange, value }: CalendarProps) => (
  <DatePicker
    modifiers={[datePickerStyle('graphical'), labelsHidden()]}
    onDateChange={(date) => onChange(localIsoDay(date))}
    range={max == null ? undefined : { end: noonOf(max) }}
    selection={noonOf(value)}
  />
)
