import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { ASCENT_TYPES, type AscentType } from '../../../../ascents/types'
import { Icon } from '../../../../icons/Icon'
import { m } from '../../../../paraglide/messages'
import { gradeWords } from '../../../../route/gradeWords'
import { ratingWords } from '../../../../route/ratingWords'
import { RouteMarks } from '../../../../route/row/RouteMarks'
import { ThemedText } from '../../../../theme/ThemedText'
import { useTheme } from '../../../../theme/useTheme'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../../../../ui/a11y/textScale'
import { kindOf } from '../../../../ui/kind/kind'
import { PressableRow } from '../../../../ui/press/PressableRow'
import type { Result } from '../find'

interface Props {
  /** A route's grade as it reads, a dash without one. Left out until the grades have arrived. */
  grade?: string
  /** The last of its list: no line below. */
  last?: boolean
  onPress: () => void
  result: Result
  /** How the reader did on a route. */
  type?: AscentType
}

/** One search result: what kind of thing it is, its name and where it lies. A route also shows its grade, its rating and how the reader did on it. */
export function ResultRow({ grade, last = false, onPress, result, type }: Props) {
  const { border, muted } = useTheme()
  const { icon, word } = kindOf(result.kind)
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const name = result.name || m.common_unnamed()
  const rating = result.rating ?? 0
  const spoken = [
    name,
    word,
    result.where,
    ...(result.kind === 'route' ? [type && ASCENT_TYPES[type].went(), gradeWords(grade), ratingWords(rating)] : []),
  ]
  const marks = result.kind === 'route' && (
    <RouteMarks grade={grade} gradeFk={result.gradeFk} rating={rating} type={type} />
  )
  return (
    <PressableRow
      accessibilityLabel={spoken.filter(Boolean).join(', ')}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.row, { borderColor: border }, last && { borderBottomWidth: 0 }]}
    >
      <Icon color={muted} name={icon} size={22} />
      <View style={styles.text}>
        <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={large ? undefined : 2} style={styles.name}>
          {name}
        </ThemedText>
        <Text
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          numberOfLines={large ? undefined : 1}
          style={[styles.detail, { color: muted }]}
        >
          {[word, result.where].filter(Boolean).join(' · ')}
        </Text>
        {large && marks}
      </View>
      {!large && marks}
    </PressableRow>
  )
}

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  name: { fontSize: 17, lineHeight: 22 },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  text: { flex: 1, gap: 2 },
})
