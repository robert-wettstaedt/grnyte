import { useEffect, useState } from 'react'
import { Animated, PanResponder } from 'react-native'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { pulled, speedAtRelease, swipedAway } from '../../../ui/motion/swipe'
import { springTo } from '../../../ui/motion/useSpring'

/** Finger movement in dp before it is a drag. */
const SLOP = 10

interface Card {
  /** How far down it goes until only its header shows. */
  down: number
  /** Down to where a drag may start: below the header the list scrolls. */
  grip: number
  onRest: (lowered: boolean) => void
  /** How far down it belongs now. */
  to: number
}

/** Moves the card between its two heights, from wherever it is and at the finger's speed. */
export function useCardDrag(card: Card) {
  const still = useReducedMotion()
  const [drag] = useState(() => createDrag(card.to))
  useEffect(() => drag.set(card, still))
  return drag
}

function createDrag(start: number) {
  const place = new Animated.Value(start)
  let card: Card = { down: 0, grip: 0, onRest: () => undefined, to: start }
  let still = false
  let from = 0
  let going = start
  let movedAt = 0
  const go = (to: number, velocity: number) => {
    going = to
    springTo(place, to, still, { velocity }).start()
  }
  const settle = (dy: number, perMs: number) => {
    const lowered = swipedAway(from + dy, perMs, card.down)
    go(lowered ? card.down : 0, perMs * 1000)
    card.onRest(lowered)
  }
  return {
    handlers: PanResponder.create({
      // Not `y0`: React Native sets that only once the drag is taken.
      onMoveShouldSetPanResponder: (_event, { dx, dy, moveY }) =>
        moveY - dy < card.grip + going && Math.abs(dy) > SLOP && Math.abs(dy) > Math.abs(dx),
      onPanResponderGrant: ({ nativeEvent }) => {
        from = going
        movedAt = nativeEvent.timestamp
        place.stopAnimation((now) => (from = now))
      },
      onPanResponderMove: ({ nativeEvent }, { dy }) => {
        movedAt = nativeEvent.timestamp
        place.setValue(Math.min(pulled(from + dy, card.down), card.down))
      },
      onPanResponderRelease: ({ nativeEvent }, { dy, vy }) =>
        settle(dy, speedAtRelease(vy, nativeEvent.timestamp - movedAt)),
      onPanResponderTerminate: (_event, { dy }) => settle(dy, 0),
    }).panHandlers,
    place,
    set: (next: Card, reduced: boolean) => {
      card = next
      still = reduced
      if (going !== next.to) go(next.to, 0)
    },
  }
}
