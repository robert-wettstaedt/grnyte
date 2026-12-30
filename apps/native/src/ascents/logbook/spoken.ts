import { m } from '../../paraglide/messages'
import { gradeWords } from '../../route/gradeWords'
import type { GradeOf } from '../../settings/useGradeOf'
import type { Ascent } from '../ascent'
import { conditionsOf, waitingOf } from '../row/spoken'
import { ASCENT_TYPES } from '../types'
import type { LogbookAscent } from './ascent'

/** "7A, 2 of 3 stars", without what is missing. Stars that were taken back are stored as 0. */
const verdict = (grade: string | undefined, rating: null | number | undefined) =>
  [grade, rating ? m.search_rating({ count: rating }) : undefined].filter(Boolean).join(', ')

/** "Opinion 7A+, 3 of 3 stars": the climber's own, named because the route's grade and stars stand in the same row. One
 *  without a grade does not say so: nobody asked. */
export function opinionOf({ gradeFk, rating }: Partial<Pick<Ascent, 'gradeFk' | 'rating'>>, gradeOf: GradeOf) {
  const own = verdict(gradeFk == null ? undefined : gradeOf(gradeFk), rating)
  return own === '' ? undefined : `${m.events_ascentOpinion()} ${own}`
}

/** The row in one sentence for a screen reader, in the order it is drawn. The note and the photos follow on their own. */
export const spokenLogbook = (ascent: LogbookAscent, gradeOf: GradeOf, imperial: boolean) =>
  [
    ascent.route.name || m.common_unnamed(),
    ASCENT_TYPES[ascent.type].went(),
    ...ascent.route.places,
    verdict(gradeWords(gradeOf(ascent.route.gradeFk)), ascent.route.rating),
    opinionOf(ascent, gradeOf),
    conditionsOf(ascent, imperial),
    waitingOf(ascent),
  ]
    .filter(Boolean)
    .join(', ')
