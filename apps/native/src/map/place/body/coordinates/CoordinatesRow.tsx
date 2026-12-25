import { Pressable, StyleSheet, View } from 'react-native'
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated'
import { Icon } from '../../../../icons/Icon'
import { m } from '../../../../paraglide/messages'
import { ThemedText } from '../../../../theme/ThemedText'
import { useTheme } from '../../../../theme/useTheme'

interface Props {
  /** For a moment after a tap. */
  copied: boolean
  onCopy: () => void
  words: string
}

/** Milliseconds of a fade. With reduced motion the icon changes at once. */
const FADE = 150
const arriving = FadeIn.duration(FADE)
const leaving = FadeOut.duration(FADE)
const ICON = 20

/** Coordinates that a tap copies. The icon says so and then that it happened. */
export function CoordinatesRow({ copied, onCopy, words }: Props) {
  const { border, muted, selected, text } = useTheme()
  return (
    <Pressable
      accessibilityLabel={`${m.parking_copyCoordinates()}, ${words}`}
      accessibilityRole="button"
      onPress={onCopy}
      style={({ pressed }) => [styles.row, { borderColor: border }, pressed && { backgroundColor: selected }]}
      testID="coordinates"
    >
      {/* Larger, a half of it is wider than the row, and its comma stands on a line of its own. */}
      <ThemedText maxFontSizeMultiplier={2.5} style={styles.words}>
        {words}
      </ThemedText>
      <View style={styles.icon}>
        <LayoutAnimationConfig skipEntering skipExiting>
          <Animated.View entering={arriving} exiting={leaving} key={String(copied)} style={StyleSheet.absoluteFill}>
            {/* Not the tint, which is hardly seen on the dark glass. */}
            <Icon color={copied ? text : muted} name={copied ? 'check' : 'copy'} size={ICON} />
          </Animated.View>
        </LayoutAnimationConfig>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  icon: { height: ICON, width: ICON },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  words: { flex: 1, fontSize: 17, fontVariant: ['tabular-nums'], lineHeight: 22 },
})
