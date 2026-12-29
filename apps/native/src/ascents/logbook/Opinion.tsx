import { StyleSheet, Text, View } from 'react-native'
import { m } from '../../paraglide/messages'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import { useTheme } from '../../theme/useTheme'
import { BADGE } from '../../ui/group'
import type { Ascent } from '../ascent'
import { UNSPOKEN } from '../row/opening/ToggleRow'
import { opinionOf } from './spoken'

interface Props {
  ascent: Partial<Pick<Ascent, 'gradeFk' | 'rating'>>
  /** The conditions, and whatever else there is to say in words. */
  facts?: string
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (id: number) => string | undefined
}

/** The grade and stars the climber gave, for a row that shows the route's. The row says them for a screen reader. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function Opinion({ ascent: { gradeFk, rating }, facts, gradeOf }: Props) {
  const { muted } = useTheme()
  const grade = gradeFk == null ? undefined : gradeOf(gradeFk)
  return (
    <View {...UNSPOKEN} style={[styles.line, styles.all]}>
      {opinionOf({ gradeFk, rating }, gradeOf) != null && (
        <View style={styles.line}>
          <Text style={[styles.fact, { color: muted }]}>{m.events_ascentOpinion()}</Text>
          {gradeFk != null && grade != null && <GradeTag gradeId={gradeFk} label={grade} />}
          {!!rating && <Stars rating={rating} />}
        </View>
      )}
      {!!facts && <Text style={[styles.fact, { color: muted }]}>{facts}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  all: { columnGap: 16 },
  fact: { fontSize: 13, lineHeight: 18 },
  // One line stays in the middle of its height.
  line: {
    alignContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    minHeight: BADGE,
  },
})
