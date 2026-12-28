import { Pressable, StyleSheet } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { GROUP, groupRow, useGroupColors } from '../../../ui/group'

/** The last row of a group that shows only some of the ascents. */
export function SeeAllRow({ count, onPress }: { count: number; onPress: () => void }) {
  const { muted, selected, tint } = useTheme()
  const { group } = useGroupColors()
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [groupRow(false, true), styles.row, { backgroundColor: pressed ? selected : group }]}
      testID="seeAllAscents"
    >
      <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.words, { color: tint }]}>
        {m.ascents_seeAll({ count })}
      </ThemedText>
      <Icon color={muted} name="chevron-right" size={16} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 11,
  },
  words: { flex: 1, fontSize: 17, lineHeight: 22 },
})
