import { useSyncExternalStore } from 'react'
import { AccessibilityInfo } from 'react-native'

let still = false
let listening = false
const readers = new Set<() => void>()

/** The system's reduced motion setting. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => still)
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
