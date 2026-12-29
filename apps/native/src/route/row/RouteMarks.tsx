import { useWindowDimensions, View } from 'react-native'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import type { AscentType } from '../../ascents/types'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { GradeTag } from '../GradeTag'
import { Stars } from '../Stars'

interface Props {
  /** The grade as it reads, once the grades have arrived. */
  grade: string | undefined
  /** Left out, the route has none. */
  gradeFk: null | number | undefined
  rating: number
  /** How the climber the list is about did on it. */
  type?: AscentType
}

/** At the end of a route's row: its grade above its stars, and how it was climbed. The row says it all for a screen reader. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function RouteMarks({ grade, gradeFk, rating, type }: Props) {
  // Large text puts them below the row's words, which start at the left.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const graded = grade != null && gradeFk != null
  return (
    <View style={{ alignItems: large ? 'flex-start' : 'flex-end', gap: 4 }}>
      {(type || graded) && (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
          {type && <TypeBadge type={type} />}
          {graded && <GradeTag gradeId={gradeFk} label={grade} />}
        </View>
      )}
      <Stars rating={rating} />
    </View>
  )
}
