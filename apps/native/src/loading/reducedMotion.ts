import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from 'react-native'
import { useReducedMotion as useReducedAtStart } from 'react-native-reanimated'

let still: boolean | undefined
let listening = false
const readers = new Set<() => void>()

/** The system's reduced motion setting. */
export function useReducedMotion(): boolean {
  // Reanimated read the setting when the app started, so the first render knows it. The own read follows changes.
  const atStart = useReducedAtStart()
  return useSyncExternalStore(subscribe, () => still) ?? atStart
}

function subscribe(reader: () => void) {
  // One read and one listener for the app, however many placeholders ask.
  if (!listening) {
    listening = true
    const set = (value: boolean) => {
      still = value
      readers.forEach((tell) => tell())
    }
    void AccessibilityInfo.isReduceMotionEnabled().then(set)
    AccessibilityInfo.addEventListener('reduceMotionChanged', set)
  }
  readers.add(reader)
  return () => void readers.delete(reader)
}
