import { conditionsOf } from '../../ascents/row/spoken'
import { ASCENT_TYPES } from '../../ascents/types'
import { m } from '../../paraglide/messages'
import type { EntryRow } from '../rows/entity'

/** The ascent in one sentence for a screen reader. The note follows on its own. */
export function spokenAscent(
  { ascent, entity }: EntryRow,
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
