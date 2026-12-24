import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { useState } from 'react'
import { AscentTypeField } from '../../forms/fields/choice/AscentTypeField'
import type { AscentType } from '../../forms/fields/choice/ascentTypes'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { NumberField } from '../../forms/fields/number/NumberField'
import { DateField } from '../../forms/fields/tapped/DateField'
import type { Stars } from '../../forms/fields/tapped/rating'
import { RatingField } from '../../forms/fields/tapped/RatingField'
import { ToggleField } from '../../forms/fields/tapped/ToggleField'

export interface SampleValues {
  date?: string
  grade?: number
  opacity?: number
  stars?: Stars
  temperature?: number
  type?: AscentType
  visible?: boolean
}

/** Every field but text, as a form holds them. */
export function SampleFields({ onChange }: { onChange?: (values: SampleValues) => void }) {
  const [values, setValues] = useState<SampleValues>({})
  const set = (change: SampleValues) => {
    const next = { ...values, ...change }
    setValues(next)
    onChange?.(next)
  }
  return (
    <>
      <FieldGroup>
        <GradeField
          grades={FONT_LADDER}
          label="Grade"
          name="gradeFk"
          onChange={(grade) => set({ grade })}
          optional
          scale="FB"
          value={values.grade}
        />
        <RatingField label="Rating" name="rating" onChange={(stars) => set({ stars })} optional value={values.stars} />
        <AscentTypeField name="type" onChange={(type) => set({ type })} value={values.type} />
      </FieldGroup>
      <FieldGroup>
        <DateField
          label="Date"
          max={localIsoDay(new Date())}
          name="date"
          onChange={(date) => set({ date })}
          optional
          value={values.date}
        />
        <NumberField
          hint="Helps others pick their day, and puts your grade opinion in context."
          label="Temperature"
          max={40}
          min={-10}
          name="temperature"
          onChange={(temperature) => set({ temperature })}
          optional
          step={2}
          unit="°C"
          value={values.temperature}
        />
        <NumberField
          decimals={2}
          label="Opacity"
          max={1}
          min={0}
          name="opacity"
          onChange={(opacity) => set({ opacity })}
          optional
          placeholder="1"
          value={values.opacity}
        />
      </FieldGroup>
      <FieldGroup>
        <ToggleField
          hint="Only people with the right to edit see it, until you switch it on."
          label="Visible"
          name="visible"
          onChange={(visible) => set({ visible })}
          value={values.visible ?? false}
        />
      </FieldGroup>
    </>
  )
}
