import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import { FirstAscensionistsField } from '../../forms/fields/firstAscensionists/FirstAscensionistsField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { NumberField } from '../../forms/fields/number/NumberField'
import { PageField } from '../../forms/fields/page/PageField'
import { TagsField } from '../../forms/fields/tags/TagsField'
import type { Stars } from '../../forms/fields/tapped/rating'
import { RatingField } from '../../forms/fields/tapped/RatingField'
import { TextField } from '../../forms/fields/text/TextField'
import { m } from '../../paraglide/messages'
import type { RouteValues } from './device/values'
import { FieldPair } from './FieldPair'
import { RatingGuide } from './RatingGuide'

/** The pages of the form beside its first one, as in their addresses. */
export type RouteStep = 'description' | 'first-ascensionists' | 'tags'

interface Props {
  conflicts?: FieldConflicts<RouteValues>
  /** Easy to hard. */
  grades: Grade[]
  /** Whether there is a tag to choose or to take off. */
  hasTags: boolean
  onChange: (change: Partial<RouteValues>) => void
  /** Opens what to weigh in a rating. */
  onGuide: () => void
  onOpen: (step: RouteStep) => void
  scale: GradingScale
  values: RouteValues
}

/** What of a route a member can change. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, checked on devices
export function RouteFields({ conflicts = {}, grades, hasTags, onChange, onGuide, onOpen, scale, values }: Props) {
  const moves = Object.keys(conflicts).length > 0
  const choice = (field: keyof RouteValues, label: string) => {
    const conflict = conflicts[field]
    return conflict && <ConflictField key={`${field}-conflict`} label={label} {...conflict.choice} />
  }
  return (
    <>
      <FieldPair
        apart={conflicts.name != null || conflicts.description != null}
        first={[
          <TextField
            hint={m.routes_form_nameHint()}
            key="name"
            kind="name"
            label={m.routes_form_nameLabel()}
            name="name"
            onChangeText={(name) => onChange({ name })}
            optional
            value={values.name}
            version={conflicts.name?.version}
          />,
          choice('name', m.routes_form_nameLabel()),
        ]}
        moves={moves}
        second={[
          <PageField
            hint={m.routes_form_descriptionHint()}
            key="description"
            label={m.routes_form_descriptionLabel()}
            name="description"
            onOpen={() => onOpen('description')}
            optional
            other={conflicts.description?.other}
            value={values.description}
            version={conflicts.description?.version}
          />,
          choice('description', m.routes_form_descriptionLabel()),
        ]}
      />
      <FieldPair
        apart={conflicts.gradeFk != null || conflicts.rating != null}
        first={[
          <GradeField
            grades={grades}
            hint={m.routes_form_gradeHint()}
            key="gradeFk"
            label={m.routes_form_gradeLabel()}
            name="gradeFk"
            onChange={(gradeFk) => onChange({ gradeFk: gradeFk ?? null })}
            optional
            scale={scale}
            value={values.gradeFk ?? undefined}
          />,
          choice('gradeFk', m.routes_form_gradeLabel()),
        ]}
        moves={moves}
        second={[
          <RatingField
            key="rating"
            label={m.routes_form_ratingLabel()}
            name="rating"
            onChange={(rating) => onChange({ rating: rating ?? null })}
            optional
            value={(values.rating || undefined) as Stars | undefined}
          />,
          choice('rating', m.routes_form_ratingLabel()),
          <RatingGuide key="guide" onOpen={onGuide} />,
        ]}
      />
      {hasTags && (
        <FieldGroup moves={moves}>
          <TagsField key="tags" onOpen={() => onOpen('tags')} value={values.tags} />
        </FieldGroup>
      )}
      <FieldPair
        apart={conflicts.firstAscentYear != null}
        first={[
          <FirstAscensionistsField
            key="firstAscensionists"
            onOpen={() => onOpen('first-ascensionists')}
            value={values.firstAscensionists}
          />,
        ]}
        moves={moves}
        second={[
          <NumberField
            hint={m.routes_form_faYearHint()}
            key="firstAscentYear"
            label={m.routes_form_faYearLabel()}
            // Any four digits: the save refuses a year out of range. Held at 1900, a "98" would be saved as that.
            max={9999}
            min={0}
            name="firstAscentYear"
            onChange={(year) => onChange({ firstAscentYear: year ?? null })}
            optional
            value={values.firstAscentYear ?? undefined}
            version={conflicts.firstAscentYear?.version}
          />,
          choice('firstAscentYear', m.routes_form_faYearLabel()),
        ]}
      />
    </>
  )
}
