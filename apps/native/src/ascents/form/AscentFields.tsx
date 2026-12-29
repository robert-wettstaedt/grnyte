import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import { AscentTypeField } from '../../forms/fields/choice/AscentTypeField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldCards } from '../../forms/fields/group/FieldCards'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { PageField } from '../../forms/fields/page/PageField'
import { DateField } from '../../forms/fields/tapped/DateField'
import type { Stars } from '../../forms/fields/tapped/rating'
import { RatingField } from '../../forms/fields/tapped/RatingField'
import { m } from '../../paraglide/messages'
import type { AscentEdit } from './device/editedAscent'
import type { AscentValues } from './device/logAscent'

interface Props {
  conflicts?: FieldConflicts<AscentEdit>
  grades: Grade[]
  onChange: (change: Partial<AscentValues>) => void
  onOpenNotes: () => void
  scale: GradingScale
  today: string
  values: AscentValues
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, checked on devices
export function AscentFields({ conflicts = {}, grades, onChange, onOpenNotes, scale, today, values }: Props) {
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
