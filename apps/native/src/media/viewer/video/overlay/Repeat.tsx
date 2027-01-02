import { Animated, StyleSheet } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { useSpring } from '../../../../ui/motion/useSpring'
import { ToolButton } from './ToolButton'

/** In the middle of a video that has played to its end. It grows into place, and only fades with reduced motion. */
export function Repeat({ onPress, shown }: { onPress: () => void; shown: boolean }) {
  const scale = useSpring(shown ? 1 : 0.9)
  return (
    <Animated.View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.middle, { transform: [{ scale }] }]}
    >
      <ToolButton icon="rotate-ccw" label={m.media_repeat()} onPress={onPress} shown={shown} testID="repeat" />
    </Animated.View>
  )
}

const styles = StyleSheet.create({ middle: { alignItems: 'center', justifyContent: 'center' } })
