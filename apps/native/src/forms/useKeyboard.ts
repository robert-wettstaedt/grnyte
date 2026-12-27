import { useSyncExternalStore } from 'react'
import { Keyboard, type KeyboardMetrics } from 'react-native'

// iOS tells before the keyboard moves, Android only after. `Keyboard.metrics()` waits for the second on both.
const SHOW = ['keyboardWillShow', 'keyboardDidShow'] as const
const HIDE = ['keyboardWillHide', 'keyboardDidHide'] as const

// When the device turns, iOS reports a closed keyboard as shown, with no height.
const opened = (metrics: KeyboardMetrics | null | undefined) => (metrics?.height ? metrics : undefined)

let keyboard = opened(Keyboard.metrics())
SHOW.forEach((event) => Keyboard.addListener(event, ({ endCoordinates }) => (keyboard = opened(endCoordinates))))
HIDE.forEach((event) => Keyboard.addListener(event, () => (keyboard = undefined)))

const onKeyboard = (changed: () => void) => {
  const events = [...SHOW, ...HIDE].map((event) => Keyboard.addListener(event, changed))
  return () => events.forEach((event) => event.remove())
}

/** Where the open keyboard is. Not `KeyboardAvoidingView`: it misses a keyboard that is open when the page appears. */
export const useKeyboard = () => useSyncExternalStore(onKeyboard, () => keyboard)
