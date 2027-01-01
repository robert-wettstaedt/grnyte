import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import type { Versions } from '../../forms/edit/state/taken'
import { heldOf } from '../../forms/fields/check/fieldProps'
import { AscentTypeField } from '../../forms/fields/choice/AscentTypeField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldCards } from '../../forms/fields/group/FieldCards'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { NumberField } from '../../forms/fields/number/NumberField'
import { PageField } from '../../forms/fields/page/PageField'
import { DateField } from '../../forms/fields/tapped/date/DateField'
import { starsOf } from '../../forms/fields/tapped/rating/rating'
import { RatingField } from '../../forms/fields/tapped/rating/RatingField'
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
  /** The grade shown for the route, where an empty one starts. */
  routeGrade?: null | number
  scale: GradingScale
  today: string
  /** None while they are not read yet. */
  values: AscentValues | undefined
  versions?: Versions<AscentEdit>
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, checked on devices
export function AscentFields({
  conflicts = {},
  grades,
  imperial,
  onChange,
  onOpenNotes,
  routeGrade,
  scale,
  today,
  values,
  versions = {},
}: Props) {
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
            <AscentTypeField
              key="type"
              name="type"
              onChange={(type) => onChange({ type })}
              {...heldOf(values, ({ type }) => type)}
            />,
            choice('type', m.ascents_form_typeLabel()),
          ],
          [
            <GradeField
              conflicting={conflicts.gradeFk != null}
              grades={grades}
              hint={m.ascents_form_gradeHint()}
              key="gradeFk"
              label={m.ascents_form_gradeLabel()}
              name="gradeFk"
              onChange={(gradeFk) => onChange({ gradeFk: gradeFk ?? null })}
              optional
              scale={scale}
              start={routeGrade ?? undefined}
              {...heldOf(values, ({ gradeFk }) => gradeFk ?? undefined)}
            />,
            choice('gradeFk', m.ascents_form_gradeLabel()),
          ],
          [
            <RatingField
              conflicting={conflicts.rating != null}
              key="rating"
              label={m.ascents_form_ratingLabel()}
              name="rating"
              onChange={(rating) => onChange({ rating: rating ?? null })}
              optional
              {...heldOf(values, starsOf)}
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
          max={values && values.dateTime > today ? values.dateTime : today}
          name="dateTime"
          onChange={(dateTime) => dateTime && onChange({ dateTime })}
          {...heldOf(values, ({ dateTime }) => dateTime)}
        />
        {choice('dateTime', m.ascents_form_dateLabel())}
      </FieldGroup>
      <FieldCards
        apart={conflicts.temperature != null || conflicts.humidity != null}
        fields={[
          [
            <TemperatureField
              conflicting={conflicts.temperature != null}
              imperial={imperial}
              key="temperature"
              onChange={(temperature) => onChange({ temperature })}
              {...heldOf(values, ({ temperature }) => temperature)}
            />,
            choice('temperature', m.ascents_form_temperatureLabel()),
          ],
          [
            <NumberField
              conflicting={conflicts.humidity != null}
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
              {...heldOf(values, ({ humidity }) => humidity ?? undefined)}
            />,
            choice('humidity', m.ascents_form_humidityLabel()),
          ],
        ]}
        moves={moves}
      />
      <FieldGroup moves={moves}>
        <PageField
          conflicting={conflicts.notes != null}
          key="notes"
          label={m.ascents_form_notesLabel()}
          name="notes"
          onOpen={onOpenNotes}
          optional
          other={conflicts.notes?.other}
          {...heldOf(values, ({ notes }) => notes)}
          version={versions.notes}
        />
        {choice('notes', m.ascents_form_notesLabel())}
      </FieldGroup>
    </>
  )
}
