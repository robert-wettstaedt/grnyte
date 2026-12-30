import { useRouter, type Href } from 'expo-router'
import { useRef } from 'react'
import { Keyboard } from 'react-native'

/** Opens a later page of a form, such as a `TextStep`. */
export function useOpenStep() {
  const router = useRouter()
  const openedAt = useRef(-Infinity)
  return {
    open: (page: Href) => {
      openedAt.current = performance.now()
      // As in `Sheet`.
      Keyboard.dismiss()
      // `navigate`: two quick taps open one page.
      router.navigate(page)
    },
    // A save pressed with the row acts 100 ms late, before the page covers it, and would close the page over what is typed.
    // Not `isFocused`: iOS says so only once the way back has ended, and a press during it would be lost.
    /** Whether the page is still on its way: the form's action asks before it saves. */
    opening: () => performance.now() - openedAt.current <= 700,
  }
}
