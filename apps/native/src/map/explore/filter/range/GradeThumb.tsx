import { useEffect, useEffectEvent } from 'react'
import { View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { useTheme } from '../../../../theme/useTheme'

export const TOUCH = 48
const SIZE = 24
/** Quick, because a finger has just let go. */
const SETTLE = { dampingRatio: 1, duration: 200 }

interface Props {
  disabled: boolean
  grade?: string
  label: string
  /** The rungs a finger can take it to. */
  limits: readonly [min: number, max: number]
  /** From the first touch until it has settled. */
  moving: boolean
  onMove: (rung: number) => void
  onMoving: (moving: boolean) => void
  onTop: boolean
  /** Of its grade. */
  rung: number
  /** Points from one rung to the next. */
  step: number
  testID: string
  x: SharedValue<number>
}

/** One end of the grade range. It stays under the finger, and settles on its grade once let go. Moved on the UI thread:
 *  a slow form behind it does not hold it back. */
export function GradeThumb({
  disabled,
  grade,
  label,
  limits,
  moving,
  onMove,
  onMoving,
  onTop,
  rung,
  step,
  testID,
  x,
}: Props) {
  const { background, tint } = useTheme()
  const still = useReducedMotion()
  const held = useSharedValue(false)
  /** From the first touch until it has settled: meanwhile the finger places it, not `rung`. */
  const busy = useSharedValue(false)
  /** What a finger's place on the screen is on the track. The gesture's own distance lacks the way it took to begin. */
  const offset = useSharedValue(0)

  const place = useEffectEvent(() => {
    if (!busy.get()) x.set(rung * step)
  })
  // Again once settled: the range may have been reset meanwhile.
  useEffect(() => place(), [moving, rung, step])

  // A native gesture: the sheet and the form take a slanting drag away from React Native's own touches.
  const pan = usePanGesture({
    // Or the claim of `GradeTrack` would end with the first move.
    cancelsJSResponder: false,
    enabled: !disabled,
    minDistance: 0,
    // Caught while it still settles, it goes on from where it is seen.
    onBegin: ({ absoluteX }) => {
      'worklet'
      busy.set(true)
      scheduleOnRN(onMoving, true)
      held.set(true)
      x.set(x.get())
      offset.set(x.get() - absoluteX)
    },
    onFinalize: ({ absoluteX }) => {
      'worklet'
      const now = follow(x, absoluteX + offset.get(), step, limits)
      if (now != null) scheduleOnRN(onMove, now)
      held.set(false)
      const rest = Math.round(x.get() / step) * step
      if (still) {
        x.set(rest)
        busy.set(false)
        scheduleOnRN(onMoving, false)
        return
      }
      x.set(
        withSpring(rest, SETTLE, (finished) => {
          if (!finished) return
          busy.set(false)
          scheduleOnRN(onMoving, false)
        }),
      )
    },
    onUpdate: ({ absoluteX }) => {
      'worklet'
      const now = follow(x, absoluteX + offset.get(), step, limits)
      if (now != null) scheduleOnRN(onMove, now)
    },
  })
  const moved = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }))
  const grown = useAnimatedStyle(() => ({ transform: [{ scale: held.get() ? 1.3 : 1 }] }))

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        accessibilityLabel={label}
        accessibilityRole="adjustable"
        accessibilityState={{ disabled }}
        accessibilityValue={{ text: grade }}
        accessible
        // Android: a view that takes no press gets no touch inside an `RNHostView`.
        focusable
        onAccessibilityAction={({ nativeEvent }) => onMove(rung + (nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={[
          {
            alignItems: 'center',
            height: TOUCH,
            justifyContent: 'center',
            left: -TOUCH / 2,
            opacity: disabled ? 0.5 : 1,
            position: 'absolute',
            width: TOUCH,
            zIndex: onTop ? 2 : 1,
          },
          moved,
        ]}
        testID={testID}
      >
        <Animated.View style={grown}>
          <View
            style={{
              backgroundColor: tint,
              borderColor: background,
              borderRadius: SIZE / 2,
              borderWidth: 2,
              height: SIZE,
              width: SIZE,
            }}
          />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  )
}

/** Takes `x` to a finger at `to`. Returns its rung where that is another. */
function follow(x: SharedValue<number>, to: number, step: number, [least, most]: Props['limits']) {
  'worklet'
  const before = Math.round(x.get() / step)
  x.set(Math.max(least * step, Math.min(most * step, to)))
  const now = Math.round(x.get() / step)
  return now === before ? undefined : now
}
