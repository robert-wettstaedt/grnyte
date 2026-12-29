import { useLayoutEffect, useRef } from 'react'
import { stepped, within } from '../../number/numberText'
import type { StepValueProps } from './sheet'

/** `press` is one press of minus (-1) or plus (1). */
export function useSteps({ first, max, min, onChange, step = 1, value }: Omit<StepValueProps, 'children'>) {
  // The next of two fast presses comes before the first one is drawn, so `value` would count only one of them.
  const latest = useRef(value)
  useLayoutEffect(() => void (latest.current = value), [value])
  return {
    atMax: (value ?? min) >= max,
    atMin: (value ?? max) <= min,
    press: (presses: -1 | 1) => {
      latest.current =
        latest.current == null
          ? (first ?? min)
          : stepped(within({ max, min }, latest.current), presses, { max, min, step })
      onChange(latest.current)
    },
  }
}
