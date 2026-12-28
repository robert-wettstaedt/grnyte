import { MAX_ROWS } from '@grnyte/shared/entities/feed/event/card/cardView'
import { eventEntityKey, type EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import { mediaWord } from '@grnyte/shared/media/word'
import { conditionsOf } from '../../ascents/row/spoken'
import { ASCENT_TYPES } from '../../ascents/types'
import { m } from '../../paraglide/messages'
import type { ClimbRow } from './entity'

/** The climbs an entry shows at first, the one its claim is about before the others, and the `rest` behind a line. */
export function cutRows(rows: ClimbRow[], claimed: EventEntityRef | undefined) {
  const first = rows.find(({ ref }) => claimed != null && eventEntityKey(ref) === eventEntityKey(claimed))
  const all = first == null ? rows : [first, ...rows.filter((row) => row !== first)]
  return { rest: all.slice(MAX_ROWS), shown: all.slice(0, MAX_ROWS) }
}

/** Whether an entry is about one climb. */
export const isSingle = (rows: ClimbRow[]) => rows.length <= 1

/** The photos a climb shows in its row. Those of the `single` climb of an entry stand large above or below it. */
export const photosOf = ({ entity }: ClimbRow, single: boolean) => (single ? [] : (entity?.files ?? []))

/** What stands behind the line of an entry: so many climbs, and their photos. */
export function leftOut(rest: ClimbRow[]) {
  const files = rest.flatMap((row) => photosOf(row, false))
  const words = new Set(files.map(mediaWord))
  const media = words.size === 1 ? [...words][0] : 'none'
  return [
    m.events_moreEntities({ count: rest.length }),
    files.length > 0 && m.events_summaryFiles({ count: files.length, media }),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Whether a climb of several shows the button to react: after a reaction, or while it is open. */
export const showsAdd = ({ bar }: ClimbRow, expanded: boolean) =>
  bar != null && !bar.readonly && (expanded || bar.chips.length > 0)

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
