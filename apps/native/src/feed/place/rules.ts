import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { m } from '../../paraglide/messages'
import { gradeWords } from '../../route/gradeWords'
import type { GradeOf } from '../../settings/useGradeOf'
import { kindOf } from '../../ui/kind/kind'
import type { EntryRow, FeedEntity } from '../rows/entity'

/** What the link to a place reads of its row. */
export type Place = Pick<EntryRow, 'entity' | 'ref'>

export const placeKind = ({ entity, ref }: Place) =>
  kindOf(entity?.sector ? 'sector' : ref.type === 'area' || ref.type === 'block' ? ref.type : 'route')

/** The row in one sentence for a screen reader. */
export function spokenPlace(row: Place, where: string, gradeOf: GradeOf) {
  const { gradeFk, name, rating, routeId } = row.entity ?? {}
  return [
    name || m.common_unnamed(),
    placeKind(row).word,
    where,
    rating && m.search_rating({ count: rating }),
    routeId != null && gradeWords(gradeOf(gradeFk)),
  ]
    .filter(Boolean)
    .join(', ')
}

/** Where the row's block stands, if it is the one new thing of the entry. The shared card decides that. */
export const mapOf = ({ entity }: EntryRow, { geolocation }: Pick<EventCardView<FeedEntity>, 'geolocation'>) =>
  entity?.geolocation === geolocation ? geolocation : undefined

/** The one sentence about several places that does not name what they lie in. */
const NAMELESS = 'events_groupFilesRemoved'

/** Where it lies. Several places do not repeat the one their sentence names. */
export function whereOf(
  { entity }: EntryRow,
  { entityName, headline, rows }: Pick<EventCardView<FeedEntity>, 'entityName' | 'headline' | 'rows'>,
) {
  const places = entity?.places ?? []
  const named = rows.length > 1 && headline.key !== NAMELESS && places.at(-1) === entityName
  return named ? '' : places.join(', ')
}
