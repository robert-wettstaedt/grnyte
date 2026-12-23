import { useEffect, useState } from 'react'
import { PanResponder, type Animated, type LayoutChangeEvent } from 'react-native'
import { pulled, speedAtRelease, swipedAway } from './swipe'
import { springTo } from './useSpring'

/** Finger movement in dp before it is a drag and no longer a tap on what is dragged. */
const SLOP = 10

/** Lets a finger pull `place` down, and calls `onAway` when it lets go of it on its way out. Without one it does nothing. */
export function useSwipe(place: Animated.Value, onAway: (() => void) | undefined, still: boolean) {
  const [swipe] = useState(() => createSwipe(place))
  useEffect(() => swipe.set(onAway, still), [onAway, still, swipe])
  return swipe
}

function createSwipe(place: Animated.Value) {
  let away: (() => void) | undefined
  let still = false
  let height = 0
  let from = 0
  let movedAt = 0
  let speed = 0
  const back = (velocity: number) => springTo(place, 0, still, { velocity }).start()

  return {
    handlers: PanResponder.create({
      onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
        away != null && Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx),
      onPanResponderGrant: ({ nativeEvent }) => {
        from = 0
        movedAt = nativeEvent.timestamp
        place.stopAnimation((now) => (from = now))
      },
      onPanResponderMove: ({ nativeEvent }, { dy }) => {
        movedAt = nativeEvent.timestamp
        if (away != null) place.setValue(pulled(from + dy, height))
      },
      onPanResponderRelease: ({ nativeEvent }, { dy, vy }) => {
        if (away == null) return
        const perMs = speedAtRelease(vy, nativeEvent.timestamp - movedAt)
        if (!swipedAway(from + dy, perMs, height)) return back(perMs * 1000)
        speed = perMs * 1000
        away()
      },
      onPanResponderTerminate: () => {
        if (away != null) back(0)
      },
    }).panHandlers,
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      height = nativeEvent.layout.height
    },
    set: (onAway: (() => void) | undefined, reduced: boolean) => {
      away = onAway
      still = reduced
    },
    /** Of the swipe that took it away, in dp per second: the spring out takes over from it. */
    speed: () => speed,
  }
}
