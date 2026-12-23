import { Animated, Pressable, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../paraglide/messages'
import { useSpring } from '../../../ui/motion/useSpring'
import { useMapTheme } from '../../useMapTheme'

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
  const theme = useMapTheme()
  const translateY = useSpring(-(bottom ?? insets.bottom))
  return (
    <Animated.View
      style={{ bottom: EDGE, position: 'absolute', right: insets.right + right + EDGE, transform: [{ translateY }] }}
    >
      <Pressable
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
        {/* b3: 70 % of the halo colour, so the credit reads over any tile. */}
        <Text
          style={{
            backgroundColor: `${theme.halo}b3`,
            borderRadius: 4,
            color: theme.label,
            fontSize: 11,
            paddingHorizontal: 4,
          }}
        >
          © OpenStreetMap
        </Text>
      </Pressable>
    </Animated.View>
  )
}
