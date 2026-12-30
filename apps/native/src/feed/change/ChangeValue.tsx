import { Linking, StyleSheet, Text, View } from 'react-native'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import { useTheme } from '../../theme/useTheme'
import { LINK_ROOM, linkSlop } from '../../ui/press/linkRoom'
import { PressableRow } from '../../ui/press/PressableRow'
import { LineLabels } from './topo/LineLabels'
import type { Part } from './values'

interface Props {
  /** What the field was before: muted. */
  old?: boolean
  part: Part
}

/** One side of a change, as the app draws that kind of value elsewhere. The row says it, so only a link is read out. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function ChangeValue({ old = false, part }: Props) {
  const { muted, text, tint } = useTheme()
  if (part.kind === 'link')
    return (
      // Not on the text: Android tells TalkBack of no link that is the whole text.
      <PressableRow
        accessibilityRole="link"
        hitSlop={linkSlop(11, 11)}
        onPress={() => void Linking.openURL(part.url).catch(() => undefined)}
        style={[styles.side, LINK_ROOM]}
      >
        <Text style={[styles.text, { color: tint }]}>{part.text}</Text>
      </PressableRow>
    )
  return (
    <View {...UNSPOKEN} style={styles.side}>
      {part.kind === 'grade' && <GradeTag gradeId={part.gradeId} label={part.text} />}
      {part.kind === 'stars' && <Stars rating={part.rating} />}
      {part.kind === 'type' && <TypeBadge type={part.type} />}
      {part.kind === 'labels' && <LineLabels labels={part.labels} />}
      {part.kind !== 'grade' && part.kind !== 'labels' && part.kind !== 'stars' && (
        <Text style={[styles.text, { color: old || part.kind === 'unset' ? muted : text }]}>{part.text}</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  side: { alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8 },
  text: { flexShrink: 1, fontSize: 16, lineHeight: 22 },
})
