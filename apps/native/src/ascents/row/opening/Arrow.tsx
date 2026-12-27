import { StyleSheet, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Icon } from '../../../icons/Icon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { useTheme } from '../../../theme/useTheme'
import { useFirstLine } from '../../../ui/group'
import { ROW_SPRING } from '../../../ui/motion/useLayoutMotion'

export const ARROW = 16

interface Props {
  expanded: boolean
  /** Without anything to open only its room stays, so that what stands before it lines up from row to row. */
  shown: boolean
}

/** Says that a row opens: down while it is closed, up while it is open. */
export function Arrow({ expanded, shown }: Props) {
  const { muted } = useTheme()
  const height = useFirstLine()
  const still = useReducedMotion()
  const turn = expanded ? '180deg' : '0deg'
  const turned = useAnimatedStyle(() => ({
    transform: [{ rotate: still ? turn : withSpring(turn, ROW_SPRING) }],
  }))
  return (
    <View style={[styles.room, { height }]}>
      {shown && (
        <Animated.View style={turned}>
          <Icon color={muted} name="chevron-down" size={ARROW} />
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  room: { justifyContent: 'center', width: ARROW },
})
