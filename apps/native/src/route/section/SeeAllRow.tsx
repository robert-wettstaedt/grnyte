import { StyleSheet } from 'react-native'
import { Icon } from '../../icons/Icon'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP, groupRow, useGroupColors } from '../../ui/group'
import { PressableRow } from '../../ui/press/PressableRow'

interface Props {
  /** A group by itself: round corners above too. */
  alone?: boolean
  /** With how many there are: "See all 7 ascents". */
  label: string
  onPress: () => void
  testID: string
}

/** The last row of a group that shows only some of what a page of its own lists. */
export function SeeAllRow({ alone = false, label, onPress, testID }: Props) {
  const { muted, tint } = useTheme()
  const { group } = useGroupColors()
  return (
    <PressableRow
      accessibilityRole="button"
      onPress={onPress}
      style={[groupRow(alone, true), styles.row, { backgroundColor: group }]}
      testID={testID}
    >
      <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.words, { color: tint }]}>
        {label}
      </ThemedText>
      <Icon color={muted} name="chevron-right" size={16} />
    </PressableRow>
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
