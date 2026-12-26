import { useEffect } from 'react'
import { usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler'
import {
  Easing,
  ReduceMotion,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { knocked } from '../../../../feedback/haptics'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { FALL, PEAK, RISE } from '../../../../logo/light'
import { WAVE } from '../timeline'
import { knock, NO_KNOCKS, type Knocks } from './knocks'
import { follow, pulledTo, RETURN_TAKES, returned, type Way } from './pull'

const HOME: Way = { x: 0, y: 0 }

// Every motion here answers a touch, so none is left to the system's reduced motion: the hook decides what each does then.
const NEVER = { reduceMotion: ReduceMotion.Never }

/** The logo's scale springs under the finger and back. Not inside the gesture: the compiler lifts it off the UI thread. */
const pressTo = (scale: number, reduced: boolean) => {
  'worklet'
  return withSpring(scale, { ...NEVER, damping: reduced ? 36 : 22, mass: 1, stiffness: 320 })
}

/** The seconds of the way back, which `returned` turns into a place. */
const running = () => {
  'worklet'
  return withTiming(RETURN_TAKES, { ...NEVER, duration: RETURN_TAKES * 1000, easing: Easing.linear })
}

/** A face's light from a knock. One that is still on its way goes on until this one begins. */
const glowing = (face: number) => {
  'worklet'
  const eased = Easing.out(Easing.cubic)
  return withDelay(
    50 * face,
    withSequence(
      withTiming(PEAK, { ...NEVER, duration: RISE * 1000, easing: eased }),
      withTiming(1, { ...NEVER, duration: FALL * 1000, easing: eased }),
    ),
    ReduceMotion.Never,
  )
}

/** The touches on the welcome page's logo: a drag pulls it and lets it spring back, a tap knocks on it. */
export function useRock(time: SharedValue<number>) {
  const reduced = useReducedMotion()
  const knocks = useSharedValue<Knocks>(NO_KNOCKS)
  const glows = [useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1), useSharedValue(1)]
  const press = useSharedValue(1)
  /** Where a finger holds the rock or has let it go, and how fast it went then. */
  const letGo = useSharedValue({ place: HOME, speed: HOME })
  /** Seconds since then. It stands at 0 while a finger holds the rock. */
  const since = useSharedValue(0)
  /** What the finger's place on the screen is as a way from the rock's own place. */
  const offset = useSharedValue(HOME)

  const rock = useDerivedValue(() => {
    const { place, speed } = letGo.get()
    return {
      x: returned(place.x, speed.x, since.get(), reduced),
      y: returned(place.y, speed.y, since.get(), reduced),
    }
  })

  // The clock goes back when motion is reduced, and an old knock would run again once it gets there.
  useEffect(() => {
    if (reduced) knocks.set(NO_KNOCKS)
  }, [knocks, reduced])

  const pan = usePanGesture({
    // A second finger would move the place that is measured to the middle of both.
    maxPointers: 1,
    // From the first move, so the page does not scroll under a drag that begins on the logo.
    minDistance: 0,
    // Caught on its way back, the rock goes on from where it is seen.
    onBegin: ({ absoluteX, absoluteY }) => {
      'worklet'
      const place = rock.get()
      since.set(0)
      letGo.set({ place, speed: HOME })
      const finger = pulledTo(place)
      offset.set({ x: finger.x - absoluteX, y: finger.y - absoluteY })
      press.set(pressTo(0.95, reduced))
    },
    onDeactivate: ({ absoluteX, absoluteY, canceled, velocityX, velocityY }) => {
      'worklet'
      if (canceled) return
      const finger = { x: absoluteX + offset.get().x, y: absoluteY + offset.get().y }
      const place = follow(finger)
      // The rock's share of the finger's speed: how far it would get in a frame.
      const next = follow({ x: finger.x + velocityX / 60, y: finger.y + velocityY / 60 })
      letGo.set({ place, speed: { x: (next.x - place.x) * 60, y: (next.y - place.y) * 60 } })
    },
    // It comes after every touch, also one that never moved.
    onFinalize: () => {
      'worklet'
      since.set(running())
      press.set(pressTo(1, reduced))
    },
    onUpdate: ({ absoluteX, absoluteY }) => {
      'worklet'
      letGo.set({ place: follow({ x: absoluteX + offset.get().x, y: absoluteY + offset.get().y }), speed: HOME })
    },
  })

  const tap = useTapGesture({
    maxDistance: 8,
    maxDuration: 400,
    onActivate: () => {
      'worklet'
      scheduleOnRN(knocked)
      // A loop: the compiler lifts a callback off the UI thread.
      for (let face = 0; face < glows.length; face++) glows[face].set(glowing(face))
      // Before the landing the ground is plain, and with reduced motion it stands still.
      if (!reduced && time.get() > WAVE) knocks.set(knock(knocks.get(), time.get()))
    },
    // The rock moves away from a still finger at its edge: it shrinks under the touch, and flies in the entrance.
    shouldCancelWhenOutside: false,
  })

  return { gesture: useSimultaneousGestures(pan, tap), glows, knocks, press, rock }
}
