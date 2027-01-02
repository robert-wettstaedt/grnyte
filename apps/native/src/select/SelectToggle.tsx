import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'
import { MAX_TEXT_SCALE } from '../ui/a11y/textScale'
import { LINK_ROOM, linkSlop } from '../ui/press/linkRoom'
import { PressableRow } from '../ui/press/PressableRow'

interface Props {
  label: string
  onPress: () => void
  testID: string
}

/** A word at the end of a list's heading: "Select", and while its rows are ticked "Select all" and "Done". */
export function SelectToggle({ label, onPress, testID }: Props) {
  const { tint } = useTheme()
  return (
    <PressableRow
      accessibilityRole="button"
      hitSlop={linkSlop(14, 12)}
      onPress={onPress}
      style={LINK_ROOM}
      testID={testID}
    >
      <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={{ color: tint, fontSize: 15, lineHeight: 20 }}>
        {label}
      </ThemedText>
    </PressableRow>
  )
}
