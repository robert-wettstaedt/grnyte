import { requireOptionalNativeModule } from 'expo'
import { useEffect } from 'react'
import { Keyboard } from 'react-native'

// Absent in a build from before the module: its page stays where it is.
const caret = requireOptionalNativeModule<{ show: () => Promise<void> }>('Caret')

/** Scrolls the page to the caret, also when the keyboard opens or the phone is turned while `on`. */
export function useCaretInSight(on: boolean) {
  useEffect(() => {
    if (!on) return
    const shown = Keyboard.addListener('keyboardDidShow', () => void caret?.show())
    return () => shown.remove()
  }, [on])
  return () => void caret?.show()
}
