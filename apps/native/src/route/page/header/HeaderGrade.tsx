import { StyleSheet, View } from 'react-native'
import { GradePill } from '../../../ui/pill/GradePill'
import { gradeWords } from '../../gradeWords'
import { ratingWords } from '../../ratingWords'
import { Stars } from '../../Stars'

export interface HeaderGradeProps {
  /** The grade as it reads, a dash without one. Left out until the grades have arrived. */
  grade: string | undefined
  gradeFk: number | undefined
  rating: number
}

/** The bar keeps its height at every text size, and so does the title in it. */
const GROWS = 1.2

/** A route's grade over its stars, as in the route rows, for the end of the system's header. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function HeaderGrade({ grade, gradeFk, rating }: HeaderGradeProps) {
  const spoken = [gradeWords(grade), ratingWords(rating)]
  return (
    <View accessibilityLabel={spoken.filter(Boolean).join(', ')} accessible style={styles.end}>
      {grade != null && <GradePill gradeId={gradeFk} grows={GROWS} label={grade} />}
      <Stars rating={rating} />
    </View>
  )
}

const styles = StyleSheet.create({ end: { alignItems: 'flex-end', gap: 3 } })
