import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native'
import Reanimated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../paraglide/messages'
import { useSpring } from '../../../ui/motion/useSpring'
import { useButtonPress } from '../../../ui/press/useButtonPress'
import { useRipple } from '../../../ui/useRipple'
import { useMapTheme } from '../../useMapTheme'
import { CreditText } from './CreditText'

const ANDROID = Platform.OS === 'android'
const EDGE = 8
const HEIGHT = 48
/** How far up from the safe area the credit takes taps. */
export const CREDIT_SPACE = HEIGHT + EDGE
/** How far up its text reaches. */
export const CREDIT_LINE = 24

interface Props {
  /** Points at the bottom that something else covers. The safe area unless given. */
  bottom?: number
  onPress: () => void
  /** Points at the right that something else covers. */
  right?: number
}

/** The base map's credit, always on the map. Leads to everybody's credits. */
export function CreditCorner({ bottom, onPress, right = 0 }: Props) {
  const insets = useSafeAreaInsets()
  const { look, press } = useButtonPress({ atOnce: true })
  // 1a: Material's 10 %.
  const words = useRipple(`${useMapTheme().label}1a`)
  const translateY = useSpring(-(bottom ?? insets.bottom))
  return (
    <Animated.View
      style={{ bottom: EDGE, position: 'absolute', right: insets.right + right + EDGE, transform: [{ translateY }] }}
    >
      <Pressable
        {...(ANDROID ? words.press : press)}
        accessibilityHint={m.map_showAttribution()}
        accessibilityRole="button"
        onPress={onPress}
        style={{
          // The small credit sits at the bottom of a touch area as tall as Android asks for.
          justifyContent: 'flex-end',
          minHeight: HEIGHT,
        }}
        testID="osmCredit"
      >
        {/* Only the words answer, not the empty room above them. */}
        <Reanimated.View onLayout={words.onLayout} pointerEvents="none" style={[styles.words, look]}>
          <CreditText />
          {ANDROID && <View {...words.ripple} style={StyleSheet.absoluteFill} />}
        </Reanimated.View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({ words: { borderRadius: 4, overflow: 'hidden' } })
