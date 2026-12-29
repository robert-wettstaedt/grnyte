import { useWindowDimensions } from 'react-native'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { useFirstLine } from '../../ui/group'
import type { FeedEntity } from './entity'

/** What the line shows of a route or a place. */
export type Named = Pick<FeedEntity, 'gradeFk' | 'name' | 'rating'>

/** The stars below the grade, and the gap between them. */
const STARS = 14

/** How the first line of a row stands. With a grade and stars it is higher: they stack, except in large text. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function useNameLine(entity: Named | undefined, gradeOf: (id: number) => string | undefined) {
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const first = useFirstLine()
  const grade = entity?.gradeFk == null ? undefined : gradeOf(entity.gradeFk)
  // Also before the grade has arrived, or the row would grow.
  const stacked = !large && entity?.gradeFk != null && !!entity.rating
  return { first, grade, height: stacked ? first + STARS : first, large }
}
