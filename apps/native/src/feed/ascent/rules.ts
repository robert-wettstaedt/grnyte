import { opinionOf } from '../../ascents/logbook/spoken'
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
  return [
    entity.name || m.common_unnamed(),
    entity.ascentType && ASCENT_TYPES[entity.ascentType].went(),
    // A rating that was taken back is stored as 0.
    !!entity.rating && m.search_rating({ count: entity.rating }),
    entity.gradeFk != null && gradeOf(entity.gradeFk),
    ascent && opinionOf(ascent, gradeOf),
    ascent && conditionsOf(ascent, imperial),
  ]
    .filter(Boolean)
    .join(', ')
}
