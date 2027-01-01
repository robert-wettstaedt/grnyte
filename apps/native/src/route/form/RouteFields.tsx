import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import type { Versions } from '../../forms/edit/state/taken'
import { heldOf } from '../../forms/fields/check/fieldProps'
import { FirstAscensionistsField } from '../../forms/fields/firstAscensionists/FirstAscensionistsField'
import { GradeField } from '../../forms/fields/grade/GradeField'
import { FieldCards } from '../../forms/fields/group/FieldCards'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { NumberField } from '../../forms/fields/number/NumberField'
import { PageField } from '../../forms/fields/page/PageField'
import { TagsField } from '../../forms/fields/tags/TagsField'
import { starsOf } from '../../forms/fields/tapped/rating/rating'
import { RatingField } from '../../forms/fields/tapped/rating/RatingField'
import { TextField } from '../../forms/fields/text/TextField'
import { m } from '../../paraglide/messages'
import type { RouteValues } from './device/values'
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
  /** None while they are not read yet. */
  values: RouteValues | undefined
  versions?: Versions<RouteValues>
}

/** What of a route a member can change. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories, checked on devices
export function RouteFields({
  conflicts = {},
  grades,
  hasTags,
  onChange,
  onGuide,
  onOpen,
  scale,
  values,
  versions = {},
}: Props) {
  const moves = Object.keys(conflicts).length > 0
  const choice = (field: keyof RouteValues, label: string) => {
    const conflict = conflicts[field]
    return conflict && <ConflictField key={`${field}-conflict`} label={label} {...conflict.choice} />
  }
  return (
    <>
      <FieldCards
        apart={conflicts.name != null || conflicts.description != null}
        fields={[
          [
            <TextField
              conflicting={conflicts.name != null}
              hint={m.routes_form_nameHint()}
              key="name"
              kind="name"
              label={m.routes_form_nameLabel()}
              name="name"
              onChangeText={(name) => onChange({ name })}
              optional
              {...heldOf(values, ({ name }) => name)}
              version={versions.name}
            />,
            choice('name', m.routes_form_nameLabel()),
          ],
          [
            <PageField
              conflicting={conflicts.description != null}
              hint={m.routes_form_descriptionHint()}
              key="description"
              label={m.routes_form_descriptionLabel()}
              name="description"
              onOpen={() => onOpen('description')}
              optional
              other={conflicts.description?.other}
              {...heldOf(values, ({ description }) => description)}
              version={versions.description}
            />,
            choice('description', m.routes_form_descriptionLabel()),
          ],
        ]}
        moves={moves}
      />
      <FieldCards
        apart={conflicts.gradeFk != null || conflicts.rating != null}
        fields={[
          [
            <GradeField
              conflicting={conflicts.gradeFk != null}
              grades={grades}
              hint={m.routes_form_gradeHint()}
              key="gradeFk"
              label={m.routes_form_gradeLabel()}
              name="gradeFk"
              onChange={(gradeFk) => onChange({ gradeFk: gradeFk ?? null })}
              optional
              scale={scale}
              {...heldOf(values, ({ gradeFk }) => gradeFk ?? undefined)}
            />,
            choice('gradeFk', m.routes_form_gradeLabel()),
          ],
          [
            <RatingField
              conflicting={conflicts.rating != null}
              key="rating"
              label={m.routes_form_ratingLabel()}
              name="rating"
              onChange={(rating) => onChange({ rating: rating ?? null })}
              optional
              {...heldOf(values, starsOf)}
            />,
            choice('rating', m.routes_form_ratingLabel()),
            <RatingGuide key="guide" onOpen={onGuide} />,
          ],
        ]}
        moves={moves}
      />
      {hasTags && (
        <FieldGroup moves={moves}>
          <TagsField
            key="tags"
            onOpen={() => onOpen('tags')}
            {...heldOf(values, ({ tags }) => tags)}
            version={versions.tags}
          />
        </FieldGroup>
      )}
      <FieldCards
        apart={conflicts.firstAscentYear != null}
        fields={[
          [
            <FirstAscensionistsField
              key="firstAscensionists"
              onOpen={() => onOpen('first-ascensionists')}
              {...heldOf(values, ({ firstAscensionists }) => firstAscensionists)}
              version={versions.firstAscensionists}
            />,
          ],
          [
            <NumberField
              conflicting={conflicts.firstAscentYear != null}
              hint={m.routes_form_faYearHint()}
              key="firstAscentYear"
              label={m.routes_form_faYearLabel()}
              // Any four digits: the save refuses a year out of range. Held at 1900, a "98" would be saved as that.
              max={9999}
              min={0}
              name="firstAscentYear"
              onChange={(year) => onChange({ firstAscentYear: year ?? null })}
              optional
              {...heldOf(values, ({ firstAscentYear }) => firstAscentYear ?? undefined)}
              version={versions.firstAscentYear}
            />,
            choice('firstAscentYear', m.routes_form_faYearLabel()),
          ],
        ]}
        moves={moves}
      />
    </>
  )
}
