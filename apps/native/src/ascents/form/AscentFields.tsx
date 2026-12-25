import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { AscentTypeField } from '../../forms/fields/choice/AscentTypeField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { PageField } from '../../forms/fields/page/PageField'
import { DateField } from '../../forms/fields/tapped/DateField'
import { RatingField } from '../../forms/fields/tapped/RatingField'
import { m } from '../../paraglide/messages'
import type { AscentValues } from './device/logAscent'

interface Props {
  grades: Grade[]
  onChange: (change: Partial<AscentValues>) => void
  onOpenNotes: () => void
  scale: GradingScale
  /** The latest day it can have been, `YYYY-MM-DD`. */
  today: string
  values: AscentValues
}

export function AscentFields({ grades, onChange, onOpenNotes, scale, today, values }: Props) {
  return (
    <>
      <FieldGroup>
        <AscentTypeField name="type" onChange={(type) => onChange({ type })} value={values.type} />
        <GradeField
          grades={grades}
          hint={m.ascents_form_gradeHint()}
          label={m.ascents_form_gradeLabel()}
          name="gradeFk"
          onChange={(gradeFk) => onChange({ gradeFk })}
          optional
          scale={scale}
          value={values.gradeFk}
        />
        <RatingField
          label={m.ascents_form_ratingLabel()}
          name="rating"
          onChange={(rating) => onChange({ rating })}
          optional
          value={values.rating}
        />
      </FieldGroup>
      <FieldGroup>
        <DateField
          label={m.ascents_form_dateLabel()}
          max={today}
          name="dateTime"
          onChange={(date) => onChange({ date })}
          value={values.date}
        />
      </FieldGroup>
      <FieldGroup>
        <PageField
          label={m.ascents_form_notesLabel()}
          name="notes"
          onOpen={onOpenNotes}
          optional
          value={values.notes}
        />
      </FieldGroup>
    </>
  )
}
