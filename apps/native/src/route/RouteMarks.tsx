import { useWindowDimensions, View } from 'react-native'
import { LARGE_TEXT } from '../ui/a11y/textScale'
import { GradeTag } from './GradeTag'
import { Stars } from './Stars'

interface Props {
  /** The grade as it reads, once the grades have arrived. */
  grade: string | undefined
  /** Left out, the route has none. */
  gradeFk: null | number | undefined
  rating: number
}

/** At the end of a route's row: its grade above its stars. The row says both for a screen reader. */
export function RouteMarks({ grade, gradeFk, rating }: Props) {
  // Large text puts them below the row's words, which start at the left.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  return (
    <View style={{ alignItems: large ? 'flex-start' : 'flex-end', gap: 4 }}>
      {grade != null && gradeFk != null && <GradeTag gradeId={gradeFk} label={grade} />}
      <Stars rating={rating} />
    </View>
  )
}
