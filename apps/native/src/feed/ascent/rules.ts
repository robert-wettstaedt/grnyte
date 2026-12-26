import { eventEntityKey, type EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import { mediaWord } from '@grnyte/shared/media/word'
import { conditionsOf } from '../../ascents/row/spoken'
import { ASCENT_TYPES } from '../../ascents/types'
import { m } from '../../paraglide/messages'
import type { ClimbRow, FeedEntity } from './entity'

/** The climb a claim is about first, the others in their order. */
export function climbOrder(rows: ClimbRow[], claimed: EventEntityRef | undefined): ClimbRow[] {
  const first = rows.find(({ ref }) => claimed != null && eventEntityKey(ref) === eventEntityKey(claimed))
  return first == null ? rows : [first, ...rows.filter((row) => row !== first)]
}

/** Whether an entry is about one climb and leaves out none. */
export const isSingle = (rows: ClimbRow[], more: number) => more === 0 && rows.length <= 1

/** The photos a climb shows in its row. Those of the `single` climb of an entry stand large above or below it. */
export const photosOf = ({ entity }: ClimbRow, single: boolean) => (single ? [] : (entity?.files ?? []))

/** What an entry leaves out: so many climbs, and their photos, which no row shows. */
export function leftOut(count: number, files: NonNullable<FeedEntity['files']>, rows: ClimbRow[]) {
  const shown = new Set(rows.flatMap((row) => photosOf(row, false)).map((file) => file.id))
  const hidden = files.filter((file) => !shown.has(file.id))
  const words = new Set(hidden.map(mediaWord))
  const media = words.size === 1 ? [...words][0] : 'none'
  return [m.events_moreEntities({ count }), hidden.length > 0 && m.events_summaryFiles({ count: hidden.length, media })]
    .filter(Boolean)
    .join(' · ')
}

/** Whether the button to react shows: always on the `single` climb of an entry, else after a reaction or while it is open. */
export const showsAdd = ({ bar }: ClimbRow, { expanded, single }: { expanded: boolean; single: boolean }) =>
  bar != null && !bar.readonly && (single || expanded || bar.chips.length > 0)

/** The climb in one sentence for a screen reader. The note follows on its own. */
export function spokenClimb(
  { ascent, entity }: ClimbRow,
  gradeOf: (id: number) => string | undefined,
  imperial: boolean,
) {
  if (entity == null) return m.common_ascent()
  // A rating that was taken back is stored as 0.
  const stars = (rating: number | undefined) => (rating ? m.search_rating({ count: rating }) : undefined)
  const grade = (id: number | undefined) => (id == null ? undefined : gradeOf(id))
  const own = [grade(ascent?.gradeFk), stars(ascent?.rating)].filter(Boolean).join(', ')
  return [
    entity.name || m.common_unnamed(),
    entity.ascentType && ASCENT_TYPES[entity.ascentType].went(),
    stars(entity.rating),
    grade(entity.gradeFk),
    own && `${m.events_ascentOpinion()} ${own}`,
    ascent && conditionsOf(ascent, imperial),
  ]
    .filter(Boolean)
    .join(', ')
}
