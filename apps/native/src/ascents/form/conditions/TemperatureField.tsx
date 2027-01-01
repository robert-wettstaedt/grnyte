import { temperatureField } from '@grnyte/shared/i18n/units'
import { useState } from 'react'
import { heldOf, type Held } from '../../../forms/fields/check/fieldProps'
import { NumberField } from '../../../forms/fields/number/NumberField'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { draftOr, storedFrom } from './temperature'

/** Its value is in whole degrees Celsius. */
type Props = Held<null | number> & {
  conflicting?: boolean
  imperial: boolean
  onChange: (celsius: null | number) => void
}

export function TemperatureField({ conflicting, imperial, onChange, value }: Props) {
  const field = temperatureField(getLocale(), imperial)
  const [typed, setTyped] = useState<number>()
  return (
    <NumberField
      conflicting={conflicting}
      label={m.ascents_form_temperatureLabel()}
      max={field.max}
      min={field.min}
      name="temperature"
      onChange={(next) => {
        setTyped(next)
        onChange(next == null ? null : storedFrom(field, next))
      }}
      optional
      step={field.step}
      unit={field.unit}
      {...heldOf(value, (celsius) => draftOr(field, celsius, typed))}
    />
  )
}
