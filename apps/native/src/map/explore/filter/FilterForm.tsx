import { FieldGroup, ListItem, RNHostView } from '@expo/ui'
import type { AscentStatus, ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { m } from '../../../paraglide/messages'
import { SheetForm } from '../../sheet/SheetForm'
import type { Matches } from '../match/useMatches'
import type { ChangeDraft, GradeBounds } from './draft'
import { chosenCount, withAscents, withMedia, withRating } from './edit'
import { GradeSection } from './range/GradeSection'
import { leading } from './rows/leading'
import { toggleRow } from './rows/toggleRow'
import { usePickerRow } from './rows/usePickerRow'
import type { FilterOptions } from './useFilterOptions'

interface Props {
  /** The draft without its grade range. */
  draft: ParsedRouteFilter
  onChange: ChangeDraft
  onClimbers: () => void
  onRange: (range: GradeBounds) => void
  onTags: () => void
  options: FilterOptions
  range: GradeBounds
  /** The routes `draft` keeps. Absent while they are not known. */
  totals?: Matches['totals']
}

const ratings = () => [
  { label: m.common_any(), value: 'any' },
  ...[1, 2, 3].map((count) => ({ label: m.filter_ratingMin({ count }), value: String(count) })),
]
const ascents = (): { label: string; value: 'any' | AscentStatus }[] => [
  { label: m.common_any(), value: 'any' },
  { label: m.filter_ascentTodo(), value: 'todo' },
  { label: m.filter_ascentProject(), value: 'project' },
  { label: m.filter_ascentDone(), value: 'done' },
]
const picked = (count: number) => (count > 0 ? m.filter_selectedCount({ count }) : m.common_any())

/** What narrows the map. Nothing here changes it: the sheet applies the draft. */
export function FilterForm({ draft, onChange, onClimbers, onRange, onTags, options, range, totals }: Props) {
  const pickerRow = usePickerRow()
  const { firstAscensionists, grades, scale, tags } = options
  const { ascentStatus, favoritesOnly, filter } = draft
  return (
    <SheetForm>
      {grades.length > 0 && (
        <FieldGroup.Section>
          <RNHostView matchContents={{ vertical: true }}>
            <GradeSection grades={grades} onRange={onRange} range={range} scale={scale} totals={totals} />
          </RNHostView>
        </FieldGroup.Section>
      )}
      <FieldGroup.Section>
        {pickerRow({
          label: m.filter_rating(),
          onChange: (value) => onChange((latest) => withRating(latest, value === 'any' ? value : Number(value))),
          options: ratings(),
          value: String(filter.minRating ?? 'any'),
        })}
        {pickerRow({
          label: m.filter_ascent(),
          onChange: (value) => onChange((latest) => withAscents(latest, value)),
          options: ascents(),
          value: ascentStatus ?? 'any',
        })}
      </FieldGroup.Section>
      <FieldGroup.Section>
        {toggleRow({
          label: m.filter_favoritesOnly(),
          onChange: (on) => onChange((latest) => ({ ...latest, favoritesOnly: on })),
          value: favoritesOnly,
        })}
        {toggleRow({
          label: m.filter_hasTopo(),
          onChange: (on) => onChange((latest) => withMedia(latest, 'hasTopo', on)),
          value: filter.hasTopo ?? false,
        })}
        {toggleRow({
          label: m.filter_hasBeta(),
          onChange: (on) => onChange((latest) => withMedia(latest, 'hasBeta', on)),
          value: filter.hasBeta ?? false,
        })}
      </FieldGroup.Section>
      {(tags.length > 0 || firstAscensionists.length > 0) && (
        <FieldGroup.Section>
          {tags.length > 0 && (
            <ListItem {...leading(picked(filter.tags?.length ?? 0), onTags)}>{m.filter_tags()}</ListItem>
          )}
          {firstAscensionists.length > 0 && (
            <ListItem {...leading(picked(chosenCount(draft, firstAscensionists)), onClimbers)}>
              {m.filter_firstAscensionists()}
            </ListItem>
          )}
        </FieldGroup.Section>
      )}
    </SheetForm>
  )
}
