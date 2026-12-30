import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { DELAY, ROUND } from '../../../ui/press/usePressEffect'
import type { EmojiRow } from '../search'
import { GROUPS } from './groups'

interface Props extends EmojiRow {
  onChoose: (emoji: string) => void
  /** The height its title takes, if it has one. */
  onTitle: (height: number) => void
  own: string | undefined
  /** Of one cell. */
  width: number
}

/** The least a finger needs: 44 on iOS, 48 on Android. */
export const CELL = Platform.OS === 'ios' ? 44 : 48

/** One row of emoji to tap, below its group's title if it is the first. */
export function EmojiCells({ cells, onChoose, onTitle, opens, own, width }: Props) {
  const { muted, selected, text } = useTheme()
  return (
    <View>
      {opens != null && (
        // All as high as each other, on one line, so that the grid knows where each group starts.
        <Text
          accessibilityRole="header"
          maxFontSizeMultiplier={2}
          numberOfLines={1}
          onLayout={({ nativeEvent }) => onTitle(nativeEvent.layout.height)}
          style={[styles.title, { color: muted }]}
        >
          {GROUPS[opens]?.title()}
        </Text>
      )}
      <View style={styles.row}>
        {cells.map(({ emoji, name }) => (
          // No `PressableButton`: with 80 of them the sheet opened half a second later.
          <Pressable
            accessibilityLabel={name}
            accessibilityRole="button"
            accessibilityState={{ selected: emoji === own }}
            android_ripple={{ alpha: 0.1, color: text, foreground: true, ...ROUND }}
            key={emoji}
            onPress={() => onChoose(emoji)}
            style={({ pressed }) => [styles.cell, { opacity: pressed && Platform.OS === 'ios' ? 0.4 : 1, width }]}
            testID={`emoji-${emoji}`}
            unstable_pressDelay={DELAY}
          >
            {emoji === own && <View style={[styles.own, { backgroundColor: selected }]} />}
            {/* A picture, so it keeps its size when the text grows. A few, such as ♀, are drawn in the text's color. */}
            <Text allowFontScaling={false} style={[styles.emoji, { color: text }]}>
              {emoji}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  cell: { alignItems: 'center', height: CELL, justifyContent: 'center' },
  emoji: { fontSize: 28, lineHeight: 36 },
  own: { borderRadius: CELL / 2, height: CELL, position: 'absolute', width: CELL },
  row: { flexDirection: 'row' },
  title: { fontSize: 13, fontWeight: '600', lineHeight: 18, paddingBottom: 4, paddingHorizontal: 4, paddingTop: 12 },
})
