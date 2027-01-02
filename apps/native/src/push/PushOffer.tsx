import type { ComponentProps } from 'react'
import Animated from 'react-native-reanimated'
import { GROUP } from '../ui/group'
import { useLayoutMotion } from '../ui/motion/useLayoutMotion'
import { cardFor } from './push'
import { PushSetup } from './PushSetup'

/** The ask above a page's own content. It fades away once it was answered or dismissed. */
export function PushOffer(props: Omit<ComponentProps<typeof PushSetup>, 'dismissible'>) {
  const { fadeIn, fadeOut } = useLayoutMotion()
  if (cardFor(props.view, true) == null) return null
  return (
    <Animated.View
      entering={fadeIn}
      exiting={fadeOut}
      style={{ paddingHorizontal: GROUP.margin, paddingTop: GROUP.margin }}
    >
      <PushSetup {...props} dismissible />
    </Animated.View>
  )
}
