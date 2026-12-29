import { DateTimePicker } from '@expo/ui/jetpack-compose'
import type { CalendarProps } from './Calendar'
import { noonOf, pickedDay } from './day'

/** As `Calendar.tsx`. */
export const Calendar = ({ max, onChange, value }: CalendarProps) => (
  <DateTimePicker
    // Its own ground is another shade than the sheet's.
    elementColors={{ containerColor: 'transparent' }}
    initialDate={value}
    onDateSelected={(date) => date && onChange(pickedDay(date))}
    // Read where the phone is, unlike the picked day.
    selectableDates={max == null ? undefined : { end: noonOf(max) }}
    showHeadline={false}
    showTitle={false}
    showVariantToggle={false}
  />
)
