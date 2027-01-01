import { DatePickerDialog } from '@expo/ui/jetpack-compose'
import { formatDate } from '@grnyte/shared/i18n/relativeTime'
import { useState } from 'react'
import { m } from '../../../../paraglide/messages'
import { getLocale } from '../../../../paraglide/runtime'
import { useEntering } from '../../../edit/state/entering'
import { OpensField } from '../OpensField.android'
import { noonOf, pickedDay, type DateFieldProps } from './day'

/** As `RequiredDate.tsx`: Material's field that opens the calendar. */
export function RequiredDate(props: DateFieldProps) {
  const { max, name, onChange, value, waiting } = props
  const [open, setOpen] = useState(false)
  useEntering(name, open)
  return (
    <OpensField
      {...props}
      icon="calendar"
      onOpenChange={(now) => !waiting && setOpen(now)}
      open={open}
      shown={value == null ? '' : formatDate(Date.parse(value), getLocale())}
    >
      {open && (
        <DatePickerDialog
          confirmButtonLabel={m.common_ok()}
          dismissButtonLabel={m.common_cancel()}
          initialDate={value}
          onDateSelected={(date) => {
            onChange(pickedDay(date))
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
