import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import { AscentTypeField } from '../../forms/fields/choice/AscentTypeField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldCards } from '../../forms/fields/group/FieldCards'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { NumberField } from '../../forms/fields/number/NumberField'
import { PageField } from '../../forms/fields/page/PageField'
import { DateField } from '../../forms/fields/tapped/DateField'
import type { Stars } from '../../forms/fields/tapped/rating'
import { RatingField } from '../../forms/fields/tapped/RatingField'
import { m } from '../../paraglide/messages'
import { TemperatureField } from './conditions/TemperatureField'
import type { AscentEdit } from './device/editedAscent'
import type { AscentValues } from './device/logAscent'

interface Props {
  conflicts?: FieldConflicts<AscentEdit>
  grades: Grade[]
  imperial: boolean
  onChange: (change: Partial<AscentValues>) => void
  onOpenNotes: () => void
  scale: GradingScale
  today: string
  values: AscentValues
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, checked on devices
export function AscentFields({ conflicts = {}, grades, imperial, onChange, onOpenNotes, scale, today, values }: Props) {
  const moves = Object.keys(conflicts).length > 0
  const choice = (field: keyof AscentEdit, label: string) => {
    const conflict = conflicts[field]
    return conflict && <ConflictField key={`${field}-conflict`} label={label} {...conflict.choice} />
  }
  return (
    <>
      <FieldCards
        apart={conflicts.type != null || conflicts.gradeFk != null || conflicts.rating != null}
        fields={[
          [
            <AscentTypeField key="type" name="type" onChange={(type) => onChange({ type })} value={values.type} />,
            choice('type', m.ascents_form_typeLabel()),
          ],
          [
            <GradeField
              grades={grades}
              hint={m.ascents_form_gradeHint()}
              key="gradeFk"
              label={m.ascents_form_gradeLabel()}
              name="gradeFk"
              onChange={(gradeFk) => onChange({ gradeFk: gradeFk ?? null })}
              optional
              scale={scale}
              value={values.gradeFk ?? undefined}
            />,
            choice('gradeFk', m.ascents_form_gradeLabel()),
          ],
          [
            <RatingField
              key="rating"
              label={m.ascents_form_ratingLabel()}
              name="rating"
              onChange={(rating) => onChange({ rating: rating ?? null })}
              optional
              value={(values.rating || undefined) as Stars | undefined}
            />,
            choice('rating', m.ascents_form_ratingLabel()),
          ],
        ]}
        moves={moves}
      />
      <FieldGroup moves={moves}>
        <DateField
          key="dateTime"
          label={m.ascents_form_dateLabel()}
          // One logged further east can be dated tomorrow: the picker must not start outside its range.
          max={values.dateTime > today ? values.dateTime : today}
          name="dateTime"
          onChange={(dateTime) => dateTime && onChange({ dateTime })}
          value={values.dateTime}
        />
        {choice('dateTime', m.ascents_form_dateLabel())}
      </FieldGroup>
      <FieldCards
        apart={conflicts.temperature != null || conflicts.humidity != null}
        fields={[
          [
            <TemperatureField
              imperial={imperial}
              key="temperature"
              onChange={(temperature) => onChange({ temperature })}
              value={values.temperature}
              version={conflicts.temperature?.version}
            />,
            choice('temperature', m.ascents_form_temperatureLabel()),
          ],
          [
            <NumberField
              hint={m.ascents_form_conditionsHint()}
              key="humidity"
              label={m.ascents_form_humidityLabel()}
              max={100}
              min={0}
              name="humidity"
              onChange={(humidity) => onChange({ humidity: humidity ?? null })}
              optional
              step={5}
              unit="%"
              value={values.humidity ?? undefined}
              version={conflicts.humidity?.version}
            />,
            choice('humidity', m.ascents_form_humidityLabel()),
          ],
        ]}
        moves={moves}
      />
      <FieldGroup moves={moves}>
        <PageField
          key="notes"
          label={m.ascents_form_notesLabel()}
          name="notes"
          onOpen={onOpenNotes}
          optional
          other={conflicts.notes?.other}
          value={values.notes}
          version={conflicts.notes?.version}
        />
        {choice('notes', m.ascents_form_notesLabel())}
      </FieldGroup>
    </>
  )
}
