import { Pressable, StyleSheet, Text, View } from 'react-native'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import { useTheme } from '../../theme/useTheme'
import { useNameLine, type Named } from './useNameLine'

interface Props {
  /** A second line below the name. */
  detail?: string
  /** Without it, an ascent that is gone. */
  entity: Named | undefined
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (id: number) => string | undefined
  /** Makes the name a link of its own. */
  onPress?: () => void
  /** Marks what waits to upload: after the name, in large text after the stars. */
  waiting?: boolean
}

/** The first line of a row: the name, and the grade above the community's stars. The row says the rest for a screen reader. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function NameLine({ detail, entity, gradeOf, onPress, waiting = false }: Props) {
  const { muted, text } = useTheme()
  const { first, grade, height, large } = useNameLine(entity, gradeOf)
  const { gradeFk, name, rating } = entity ?? {}
  const words = (
    <Text numberOfLines={large ? 2 : 1} style={[styles.text, { color: name ? text : muted }]}>
      {entity == null ? m.common_ascent() : name || m.common_unnamed()}
    </Text>
  )
  const box = [styles.name, { minHeight: first }]
  const cloud = waiting && (
    <View {...UNSPOKEN}>
      <Icon color={muted} name="cloud-off" size={16} />
    </View>
  )
  return (
    // One each: a name that has been large keeps its width when the text gets smaller.
    <View
      key={String(large)}
      style={large ? styles.column : [styles.line, { minHeight: height }, !!detail && styles.top]}
    >
      <View style={large ? undefined : styles.words}>
        <View style={styles.first}>
          {onPress == null ? (
            <View {...UNSPOKEN} style={box}>
              {words}
            </View>
          ) : (
            <Pressable
              accessibilityRole="link"
              hitSlop={{ bottom: 13, left: 8, right: 8, top: 13 }}
              onPress={onPress}
              style={({ pressed }) => [box, pressed && styles.pressed]}
            >
              {words}
            </Pressable>
          )}
          {!large && cloud}
        </View>
        {!!detail && (
          <Text {...UNSPOKEN} style={[styles.detail, { color: muted }]}>
            {detail}
          </Text>
        )}
      </View>
      {(!!rating || grade != null || (large && waiting)) && (
        <View {...UNSPOKEN} style={large ? styles.below : [styles.marks, { minHeight: first }]}>
          {gradeFk != null && grade != null && (
            <View style={[styles.grade, { height: first }]}>
              <GradeTag gradeId={gradeFk} label={grade} />
            </View>
          )}
          {!!rating && <Stars rating={rating} />}
          {large && cloud}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  below: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  column: { gap: 2 },
  detail: { fontSize: 13, lineHeight: 18 },
  first: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  // Its middle is that of the name's line.
  grade: { justifyContent: 'center' },
  line: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  marks: { alignItems: 'flex-end', gap: 2, justifyContent: 'center' },
  name: { flexShrink: 1, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
  text: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  top: { alignItems: 'flex-start' },
  words: { flex: 1, gap: 2 },
})
