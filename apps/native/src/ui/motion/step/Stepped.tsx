import type { ReactNode } from 'react'
import type { ViewProps } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import type { stepMotion } from './stepMotion'

type Props = {
  children: ReactNode
  /** Which sibling this is. */
  id: number | string | undefined
  motion: ReturnType<typeof stepMotion>
  style?: ViewProps['style']
}

/** Content that slides and fades to the next sibling's. What a step leaves in place, as bars, stands outside. */
export function Stepped({ children, id, motion, style }: Props) {
  return (
    // A window that turns lays all of it out again, and nothing of that is a step.
    <LayoutAnimationConfig skipEntering skipExiting>
      <Animated.View key={id} {...motion} style={style}>
        {/* What leaves goes as a whole, not part by part. */}
        <LayoutAnimationConfig skipExiting>{children}</LayoutAnimationConfig>
      </Animated.View>
    </LayoutAnimationConfig>
  )
}
