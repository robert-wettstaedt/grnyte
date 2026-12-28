import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useGroupColors } from '../../../ui/group'

/** Where Apple's glass turns solid (`turnsSolid`), it has the colour of the rows: this ground keeps them apart. */
export function SolidGround({ shown }: { shown: boolean }) {
  const { page } = useGroupColors()
  if (!isLiquidGlassAvailable()) return null
  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: page, opacity: shown ? 1 : 0 },
        { transitionDuration: 200, transitionProperty: 'opacity' },
      ]}
    />
  )
}
