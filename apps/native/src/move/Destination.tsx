import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ActionButton } from '../auth/ui/ActionButton'
import { usePress } from '../forms/actions/usePress'
import { useReducedMotion } from '../loading/reducedMotion'
import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'
import { MAX_TEXT_SCALE } from '../ui/a11y/textScale'
import { useSaid } from '../ui/a11y/useSaid'
import { useGroupColors } from '../ui/group'
import { ROW_SPRING, SWAP } from '../ui/motion/useLayoutMotion'
import type { Target } from './rules'

interface Props {
  busy?: boolean
  /** How much the keyboard covers, where the bar stands above it. */
  lift?: number
  /** How much of the page it covers, without the keyboard. */
  onHeight?: (height: number) => void
  onMove: () => void
  /** The screen reader does not read the text by itself. */
  quiet?: boolean
  /** Nothing while it is not known yet: its room stays. */
  target: Target | undefined
}

/** Over the end of the list, which fades out below it: the button that names where it goes, or what to do before it can. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function Destination({ busy, lift = 0, onHeight, onMove, quiet = false, target }: Props) {
  const { muted } = useTheme()
  // Two quick presses would both find it not busy yet.
  const press = usePress(onMove)
  // Android's colours end in an alpha already.
  const page = useGroupColors().page.slice(0, 7)
  const bars = useSafeAreaInsets()
  const still = useReducedMotion()
  const rest = Math.max(bars.bottom, 12)
  // The keyboard covers the room of the system's bar.
  const up = lift > 0 ? rest - 8 - lift : 0
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: still ? up : withSpring(up, ROW_SPRING) }] }))
  const hint = target && 'hint' in target ? target.hint : undefined
  // Only Android reads a live region by itself.
  useSaid(quiet ? '' : hint)
  const words = target && ('hint' in target ? target.hint : target.label)
  return (
    <Animated.View
      onLayout={({ nativeEvent }) => onHeight?.(nativeEvent.layout.height)}
      // The rows under a text cannot be seen, so they take no press.
      pointerEvents={hint == null ? 'box-none' : 'auto'}
      style={[styles.bar, { paddingBottom: rest, paddingLeft: bars.left + 16, paddingRight: bars.right + 16 }, moved]}
    >
      {/* Under a text the list is gone: only a button is legible over rows. */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(${page}00, ${page}${hint == null ? 'd9' : ' 40%'})` },
        ]}
      />
      <View pointerEvents="box-none" style={styles.room}>
        {target && (
          <Animated.View {...SWAP} key={words}>
            {'hint' in target ? (
              // Text, not a disabled button: it explains, there is nothing to press.
              <ThemedText
                maxFontSizeMultiplier={MAX_TEXT_SCALE}
                style={[styles.hint, { color: muted }]}
                testID="moveHint"
              >
                {target.hint}
              </ThemedText>
            ) : (
              <ActionButton busy={busy} capped label={target.label} onPress={press} testID="moveHere" />
            )}
          </Animated.View>
        )}
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  bar: { bottom: 0, left: 0, paddingTop: 32, position: 'absolute', right: 0 },
  hint: { fontSize: 15, textAlign: 'center' },
  // As tall as the button, so that the end of the list keeps its place.
  room: { alignSelf: 'center', justifyContent: 'center', maxWidth: 640, minHeight: 52, width: '100%' },
})
