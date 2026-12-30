import { useWindowDimensions, View } from 'react-native'
import type { AscentType } from '../../ascents/types'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GradePill } from '../../ui/pill/GradePill'
import { Stars } from '../Stars'
import { TypeMark } from './TypeMark'

interface Props {
  /** The grade as it reads, a dash without one. Left out until the grades have arrived. */
  grade: string | undefined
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
  return (
    <View style={{ alignItems: large ? 'flex-start' : 'flex-end', gap: 4 }}>
      {(type || grade != null) && (
        <View style={{ alignItems: 'center', flexDirection: 'row' }}>
          <TypeMark grows={MAX_TEXT_SCALE} type={type} />
          {grade != null && <GradePill gradeId={gradeFk ?? undefined} grows={MAX_TEXT_SCALE} label={grade} />}
        </View>
      )}
      <Stars rating={rating} />
    </View>
  )
}
