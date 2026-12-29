import { temperatureField } from '@grnyte/shared/i18n/units'
import { useState } from 'react'
import { NumberField } from '../../../forms/fields/number/NumberField'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { draftOr, storedFrom } from './temperature'

interface Props {
  conflicting?: boolean
  imperial: boolean
  onChange: (celsius: null | number) => void
  /** In whole degrees Celsius. */
  value: null | number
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
      value={draftOr(field, value, typed)}
    />
  )
}
