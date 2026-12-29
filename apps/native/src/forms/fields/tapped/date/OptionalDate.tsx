import { formatDate } from '@grnyte/shared/i18n/relativeTime'
import { getLocale } from '../../../../paraglide/runtime'
import { SheetField } from '../sheet/SheetField'
import { Calendar } from './Calendar'
import { startDay, type DateFieldProps } from './day'

/** A day that may be empty. The systems' calendars cannot be, so opening the sheet gives it the day they start on. */
export function OptionalDate(props: DateFieldProps) {
  const { conflicting, max, onChange, value } = props
  const shown = value ?? startDay(max)
  return (
    <SheetField
      {...props}
      // Not in a conflict: that would replace the person's own day before anything is picked.
      onOpen={() => value == null && !conflicting && onChange(shown)}
      picker={(onPick) => (
        // A calendar also reports the day it is given.
        <Calendar max={max} onChange={(day) => day !== shown && onPick(day)} value={shown} />
      )}
      spoken={value == null ? '' : formatDate(Date.parse(value), getLocale())}
    />
  )
}
