import type { DateFieldProps } from './day'
import { OptionalDate } from './OptionalDate'
import { RequiredDate } from './RequiredDate'

/** A day. One that may be empty is set and cleared in a sheet; the others open the system's calendar at once. */
export const DateField = (props: DateFieldProps) =>
  props.optional ? <OptionalDate {...props} /> : <RequiredDate {...props} />
