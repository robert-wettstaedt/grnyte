import { useState, useSyncExternalStore } from 'react'
import { Keyboard, Platform, useWindowDimensions, type KeyboardMetrics, type LayoutChangeEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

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

/** How much the keyboard covers of a page that fills the screen or a sheet of full height. The page takes the `onLayout`. */
export function useKeyboardOverlap() {
  const keyboard = useKeyboard()
  const { bottom } = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  const [page, setPage] = useState({ height, width })
  const onLayout = ({ nativeEvent: { layout } }: LayoutChangeEvent) =>
    setPage({ height: layout.height, width: layout.width })
  if (keyboard == null) return { onLayout, overlap: 0 }
  // An iPad's window can end above the keyboard. Android counts the keyboard from above the navigation bar.
  if (Platform.OS !== 'ios') return { onLayout, overlap: keyboard.height + bottom }
  // A sheet narrower than an iPad's window floats in its middle. Measuring tells its size, never its place.
  const below = page.width < width ? (height - page.height) / 2 : 0
  return { onLayout, overlap: Math.max(height - below - keyboard.screenY, 0) }
}
