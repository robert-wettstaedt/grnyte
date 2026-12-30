import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import type { AscentType } from '../../ascents/types'
import { useTheme } from '../../theme/useTheme'
import { SWAP } from '../../ui/motion/useLayoutMotion'
import { useGradeSize } from '../../ui/pill/GradePill'

interface Props {
  /** The most the grade beside it grows with the system's text size. */
  grows: number
  type: AscentType | undefined
}

/** Before a route's grade: how it was climbed. It fades when that changes, not with its row. Without a type, no room. */
export function TypeMark({ grows, type }: Props) {
  // Under the icon's see-through color: on glass and on a grey or marked row it is hard to see without.
  const { background } = useTheme()
  const { height, radius } = useGradeSize(grows)
  return (
    <LayoutAnimationConfig skipEntering skipExiting>
      {type && (
        <Animated.View
          {...SWAP}
          key={type}
          style={{ backgroundColor: background, borderRadius: radius, marginRight: 6 }}
        >
          <TypeBadge radius={radius} size={height} type={type} />
        </Animated.View>
      )}
    </LayoutAnimationConfig>
  )
}
