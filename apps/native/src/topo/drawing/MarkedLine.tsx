import { useEffect, useState, type ReactNode } from 'react'
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import { G, Path } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'
import { useReducedMotion } from '../../loading/reducedMotion'
import type { DrawnLine } from './draw'
import { lengthOf } from './path'
import { CASING, TopoLine } from './TopoLine'

const Stroke = Animated.createAnimatedComponent(Path)
const Group = Animated.createAnimatedComponent(G)
/** The share of the line still to come at which its top marker starts to show. */
const ARRIVING = 0.03
const DRAWN = { duration: 420, easing: Easing.out(Easing.cubic) }
/** How long the lines take to dim, and a line that is no longer marked to go. */
export const FADE = { duration: 150 }

type Props = {
  /** Its start holds, which go with it. */
  children?: ReactNode
  dp: number
  /** No longer marked: it is whole and fades out. */
  leaving?: boolean
  line: DrawnLine
  unit: number
}

/** The marked line at full strength over the dimmed ones. It is drawn from its start to its top, once, as it is marked. */
export function MarkedLine({ children, dp, leaving = false, line, unit }: Props) {
  const still = useReducedMotion()
  const length = lengthOf(line.d)
  /** The share of the line that is still to come. */
  const left = useSharedValue(still || leaving ? 0 : 1)
  const shown = useSharedValue(1)
  // Once faded it is taken away: on Android a group that is not at full strength costs a picture of the whole drawing.
  const [over, setOver] = useState(false)
  useEffect(() => {
    left.set(withTiming(0, DRAWN))
    if (leaving) shown.set(withTiming(0, FADE, () => scheduleOnRN(setOver, true)))
  }, [leaving, left, shown])
  const whole = useAnimatedProps(() => ({ opacity: shown.get() }))
  const dash = useAnimatedProps(() => ({ strokeDashoffset: left.get() * length }))
  // The top marker waits for the line to reach it.
  const top = useAnimatedProps(() => ({ opacity: Math.max(0, 1 - left.get() / ARRIVING) }))
  // The gap is longer than the line: a round end of the next dash would show as a dot at the top.
  const stroke = { d: line.d, fill: 'none', strokeDasharray: [length, length * 2], strokeLinecap: 'round' } as const
  if (over) return null
  return (
    <Group animatedProps={whole}>
      <Stroke {...stroke} animatedProps={dash} stroke={CASING} strokeWidth={6 * dp} />
      <Stroke {...stroke} animatedProps={dash} stroke={line.color} strokeWidth={3 * dp} />
      <TopoLine dp={dp} line={{ ...line, d: '', marker: '' }} unit={unit} />
      <Group animatedProps={top}>
        <Path
          {...stroke}
          d={line.marker}
          stroke={CASING}
          strokeDasharray={undefined}
          strokeLinejoin="round"
          strokeWidth={6 * dp}
        />
        <Path
          {...stroke}
          d={line.marker}
          stroke={line.color}
          strokeDasharray={undefined}
          strokeLinejoin="round"
          strokeWidth={3 * dp}
        />
      </Group>
      {children}
    </Group>
  )
}
