import { Animated, StyleSheet, View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import { useReducedMotion } from '../../loading/reducedMotion'
import { useTheme } from '../../theme/useTheme'
import { useSpring } from '../../ui/motion/useSpring'

const WIDTH = 36
const HEIGHT = 46
const LIFT = 12
const SPOT_SIZE = 6

/** The pin over the middle of a map: its tip is the spot. It rises while the map moves, so that the spot shows. */
export function Pin({ lifted }: { lifted: boolean }) {
  const { onTint, tint } = useTheme()
  const still = useReducedMotion()
  const translateY = useSpring(lifted && !still ? -LIFT : 0)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.middle]}
    >
      <View style={[styles.spot, { backgroundColor: tint, borderColor: onTint }]} />
      <Animated.View style={[styles.pin, { transform: [{ translateY }] }]}>
        <Svg height={HEIGHT} viewBox="0 0 36 46" width={WIDTH}>
          <Path
            d="M18 45C18 45 34.5 28.5 34.5 17.5A16.5 16.5 0 0 0 1.5 17.5C1.5 28.5 18 45 18 45Z"
            fill={tint}
            stroke={onTint}
            strokeLinejoin="round"
            strokeWidth={2}
          />
          <Circle cx={18} cy={17.5} fill={onTint} r={6} />
        </Svg>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' },
  // Twice its height, the lower half empty: its tip lies in the middle.
  pin: { height: 2 * HEIGHT, position: 'absolute' },
  spot: { borderRadius: SPOT_SIZE, borderWidth: 1, height: SPOT_SIZE, width: SPOT_SIZE },
})
