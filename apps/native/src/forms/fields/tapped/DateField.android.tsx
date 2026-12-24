import { DatePickerDialog } from '@expo/ui/jetpack-compose'
import { formatDate } from '@grnyte/shared/i18n/relativeTime'
import { useState } from 'react'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { noonOf, type DateFieldProps } from './day'
import { OpensField } from './OpensField.android'

/** As `DateField.tsx`: Material's field that opens the calendar. */
export function DateField(props: DateFieldProps) {
  const { max, onChange, optional, value } = props
  const [open, setOpen] = useState(false)
  return (
    <OpensField
      {...props}
      icon="calendar"
      onClear={optional && value != null ? () => onChange(undefined) : undefined}
      onOpenChange={setOpen}
      open={open}
      shown={value == null ? '' : formatDate(Date.parse(value), getLocale())}
    >
      {open && (
        <DatePickerDialog
          confirmButtonLabel={m.common_ok()}
          dismissButtonLabel={m.common_cancel()}
          initialDate={value}
          // The picked day comes in UTC.
          onDateSelected={(date) => {
            onChange(date.toISOString().slice(0, 10))
            setOpen(false)
          }}
          onDismissRequest={() => setOpen(false)}
          // Read where the phone is, unlike the picked day.
          selectableDates={max == null ? undefined : { end: noonOf(max) }}
        />
      )}
    </OpensField>
  )
}
