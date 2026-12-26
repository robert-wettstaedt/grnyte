import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from 'react-native'

/** By then VoiceOver has moved its focus after a menu closed, which would cut the words off, and a text is typed. */
const RESTED_MS = 1000

/** Has the screen reader read `words` once they have stood for a second, and not twice in a row. `about` tells equal words
 *  about two things apart. '' says nothing for now, `undefined` also forgets what was said. */
export function useSaid(words: string | undefined, about = '') {
  const last = useRef<string>(undefined)
  useEffect(() => {
    if (words === undefined) last.current = undefined
    const said = `${about}\n${words}`
    if (!words || last.current === said) return
    const timer = setTimeout(() => {
      last.current = said
      AccessibilityInfo.announceForAccessibility(words)
    }, RESTED_MS)
    return () => clearTimeout(timer)
  }, [about, words])
}
