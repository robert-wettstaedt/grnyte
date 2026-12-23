import { FieldGroup, ListItem, RNHostView } from '@expo/ui'
import { boundsOf, indexesOf } from '@grnyte/shared/entities/guidebook/grade/range'
import type { AscentStatus, ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import en from '@grnyte/shared/messages/en'
import { View } from 'react-native'
import { fill } from '../../../auth/message'
import { routesText } from '../../../i18n/text'
import { ThemedText } from '../../../theme/ThemedText'
import { SheetForm } from '../../sheet/SheetForm'
import type { Matches } from '../match/useMatches'
import type { GradeBounds } from './draft'
import { chosenCount, routesLeft, withAscents, withMedia, withRating } from './edit'
import { GradeRange } from './range/GradeRange'
import { leading } from './rows/leading'
import { toggleRow } from './rows/toggleRow'
import { usePickerRow } from './rows/usePickerRow'
import type { FilterOptions } from './useFilterOptions'

interface Props {
  /** The draft without its grade range. */
  draft: ParsedRouteFilter
  onChange: (draft: ParsedRouteFilter) => void
  onClimbers: () => void
  onRange: (range: GradeBounds) => void
  onTags: () => void
  options: FilterOptions
  range: GradeBounds
  /** The routes `draft` keeps. Absent while they are not known. */
  totals?: Matches['totals']
}

const RATINGS = [
  { label: en.common_any, value: 'any' },
  ...[1, 2, 3].map((count) => ({ label: fill(en.filter_ratingMin, { count }), value: String(count) })),
]
const ASCENTS: { label: string; value: 'any' | AscentStatus }[] = [
  { label: en.common_any, value: 'any' },
  { label: en.filter_ascentTodo, value: 'todo' },
  { label: en.filter_ascentProject, value: 'project' },
  { label: en.filter_ascentDone, value: 'done' },
]
const picked = (count: number) => (count > 0 ? fill(en.filter_selectedCount, { count }) : en.common_any)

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
            {/* No width of its own: its host first lays it out at that, and the handles would jump to the real one. */}
            <View style={{ minWidth: '100%', width: 0 }}>
              <GradeRange
                countByGrade={totals?.countByGrade}
                grades={grades}
                onChange={(value) => onRange(boundsOf(grades, value))}
                scale={scale}
                value={indexesOf(grades, range)}
              />
              <ThemedText
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={2}
                numberOfLines={1}
                style={{ fontSize: 15 }}
                testID="routesLeft"
              >
                {totals ? routesText(routesLeft(totals, range)) : ' '}
              </ThemedText>
            </View>
          </RNHostView>
        </FieldGroup.Section>
      )}
      <FieldGroup.Section>
        {pickerRow({
          label: en.filter_rating,
          onChange: (value) => onChange(withRating(draft, value === 'any' ? value : Number(value))),
          options: RATINGS,
          value: String(filter.minRating ?? 'any'),
        })}
        {pickerRow({
          label: en.filter_ascent,
          onChange: (value) => onChange(withAscents(draft, value)),
          options: ASCENTS,
          value: ascentStatus ?? 'any',
        })}
      </FieldGroup.Section>
      <FieldGroup.Section>
        {toggleRow({
          label: en.filter_favoritesOnly,
          onChange: (on) => onChange({ ...draft, favoritesOnly: on }),
          value: favoritesOnly,
        })}
        {toggleRow({
          label: en.filter_hasTopo,
          onChange: (on) => onChange(withMedia(draft, 'hasTopo', on)),
          value: filter.hasTopo ?? false,
        })}
        {toggleRow({
          label: en.filter_hasBeta,
          onChange: (on) => onChange(withMedia(draft, 'hasBeta', on)),
          value: filter.hasBeta ?? false,
        })}
      </FieldGroup.Section>
      {(tags.length > 0 || firstAscensionists.length > 0) && (
        <FieldGroup.Section>
          {tags.length > 0 && (
            <ListItem {...leading(picked(filter.tags?.length ?? 0), onTags)}>{en.filter_tags}</ListItem>
          )}
          {firstAscensionists.length > 0 && (
            <ListItem {...leading(picked(chosenCount(draft, firstAscensionists)), onClimbers)}>
              {en.filter_firstAscensionists}
            </ListItem>
          )}
        </FieldGroup.Section>
      )}
    </SheetForm>
  )
}
