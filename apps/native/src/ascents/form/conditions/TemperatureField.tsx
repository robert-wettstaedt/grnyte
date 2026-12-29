import { temperatureField } from '@grnyte/shared/i18n/units'
import { useState } from 'react'
import { NumberField } from '../../../forms/fields/number/NumberField'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { draftOr, storedFrom } from './temperature'

interface Props {
  imperial: boolean
  onChange: (celsius: null | number) => void
  /** In whole degrees Celsius. */
  value: null | number
  /** As `TextField`'s: another version writes its `value` into the field. */
  version?: string
}

export function TemperatureField({ imperial, onChange, value, version }: Props) {
  const field = temperatureField(getLocale(), imperial)
  const [typed, setTyped] = useState<number>()
  return (
    <NumberField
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
      // The reader's unit can arrive after the form has opened.
      version={`${field.unit} ${version ?? ''}`}
    />
  )
}
