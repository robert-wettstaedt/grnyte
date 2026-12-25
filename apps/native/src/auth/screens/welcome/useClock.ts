import { useEffect, useState } from 'react'
import { useFrameCallback, useSharedValue } from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { SETTLED } from './timeline'

// A frame after a pause may carry a long time. No part moves further than this in one frame, in seconds.
const LONGEST_FRAME = 0.1

/** The page's clock in seconds. It stands at `from` until `begin`, then runs while the page is in front and motion is not reduced. */
export function useClock(from: number, inFront: boolean) {
  const reduced = useReducedMotion()
  const time = useSharedValue(reduced ? SETTLED : from)
  const [begun, setBegun] = useState(false)
  // The first frame after a start carries no time, so the frame in which the clock begins adds nothing.
  const frame = useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet'
    time.set((now) => now + Math.min((timeSincePreviousFrame ?? 0) / 1000, LONGEST_FRAME))
  }, false)
  useEffect(() => {
    if (reduced) time.set(SETTLED)
    frame.setActive(begun && inFront && !reduced)
  }, [begun, frame, inFront, reduced, time])
  return { begin: () => setBegun(true), time }
}
