import type { temperatureField } from '@grnyte/shared/i18n/units'

type Field = Pick<ReturnType<typeof temperatureField>, 'fromInput' | 'toInput'>

// `|| 0`: rounding -0.4 gives a minus zero, which would be written as "-0".
const whole = (degrees: number) => Math.round(degrees) || 0

export const shownIn = ({ toInput }: Field, stored: number) => whole(toInput?.(stored) ?? stored)

/** What is stored of a temperature in the reader's unit: whole Celsius, so 60 °F comes back as 61 °F. */
export const storedFrom = ({ fromInput }: Field, shown: number) => whole(fromInput?.(shown) ?? shown)

/** The field's number: what was typed while it still stands for the stored value, or else that value. */
export function draftOr(field: Field, stored: null | number, typed?: number) {
  if (stored == null) return
  return typed != null && storedFrom(field, typed) === stored ? typed : shownIn(field, stored)
}
