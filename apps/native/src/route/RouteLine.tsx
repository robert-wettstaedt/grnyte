import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { m } from '../paraglide/messages'
import { ThemedText } from '../theme/ThemedText'
import { LARGE_TEXT } from '../ui/a11y/textScale'
import { GradeTag } from './GradeTag'
import { Stars } from './Stars'

interface Props {
  /** The grade as it reads, once the grades have arrived. */
  grade?: string
  gradeFk: null | number
  name: string
  rating: null | number
}

/** What a page is about: a route's name, its grade and its rating. Not to tap, so without an arrow. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function RouteLine({ grade, gradeFk, name: given, rating }: Props) {
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const name = given || m.common_unnamed()
  const stars = rating ?? 0
  const spoken = [name, gradeFk != null && grade, stars > 0 ? m.search_rating({ count: stars }) : m.search_unrated()]
  return (
    <View accessibilityLabel={spoken.filter(Boolean).join(', ')} accessible style={large ? styles.column : styles.row}>
      <ThemedText style={large ? styles.name : [styles.name, styles.beside]}>{name}</ThemedText>
      <View style={large ? styles.below : styles.end}>
        {/* There unseen until the grades arrive, or the fields would move then. */}
        {gradeFk != null && (
          <View style={{ opacity: grade == null ? 0 : 1 }}>
            <GradeTag gradeId={gradeFk} label={grade ?? '6A+'} />
          </View>
        )}
        <Stars rating={stars} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  below: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  beside: { flex: 1 },
  column: { gap: 8 },
  end: { alignItems: 'flex-end', gap: 4 },
  name: { fontSize: 17, fontWeight: '600', lineHeight: 22 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12 },
})
