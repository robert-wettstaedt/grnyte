import { StyleSheet } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'
import { MAX_TEXT_SCALE } from '../ui/a11y/textScale'
import { GROUP } from '../ui/group'

/** What the pick is for, above the rows. */
export function PickerIntro({ text }: { text: string }) {
  const { muted } = useTheme()
  return (
    <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.text, { color: muted }]}>
      {text}
    </ThemedText>
  )
}

const styles = StyleSheet.create({
  text: { fontSize: 14, lineHeight: 20, marginHorizontal: GROUP.margin },
})
