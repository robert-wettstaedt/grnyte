import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import { GradeTag } from '../../../route/GradeTag'
import { Stars } from '../../../route/Stars'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { kindOf } from '../../sheet/kind'
import type { Result } from './find'

interface Props {
  /** A route's grade as it reads. Left out, the route has none. */
  grade?: string
  /** The last of its list: no line below. */
  last?: boolean
  onPress: () => void
  result: Result
}

/** One search result: what kind of thing it is, its name and where it lies. A route also shows its grade and rating. */
export function ResultRow({ grade, last = false, onPress, result }: Props) {
  const { border, muted, selected, text } = useTheme()
  const { icon, word } = kindOf(result.kind)
  const name = result.name || m.common_unnamed()
  const rating = result.rating ?? 0
  const spoken = [
    name,
    word,
    result.where,
    ...(result.kind === 'route' ? [grade, rating > 0 ? m.search_rating({ count: rating }) : m.search_unrated()] : []),
  ]
  return (
    <Pressable
      accessibilityLabel={spoken.filter(Boolean).join(', ')}
      accessibilityRole="button"
      android_ripple={{ color: selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: border },
        last && { borderBottomWidth: 0 },
        pressed && Platform.OS === 'ios' && { backgroundColor: selected },
      ]}
    >
      <Icon color={muted} name={icon} size={22} />
      <View style={styles.text}>
        <ThemedText numberOfLines={2} style={styles.name}>
          {name}
        </ThemedText>
        <Text numberOfLines={1} style={[styles.detail, { color: muted }]}>
          <Text style={{ color: text, fontWeight: '600' }}>{word}</Text>
          {result.where === '' ? '' : ` · ${result.where}`}
        </Text>
      </View>
      {result.kind === 'route' && (
        <View style={styles.route}>
          {grade != null && result.gradeFk != null && <GradeTag gradeId={result.gradeFk} label={grade} />}
          <Stars rating={rating} />
        </View>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  name: { fontSize: 17, lineHeight: 22 },
  route: { alignItems: 'flex-end', gap: 4 },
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
