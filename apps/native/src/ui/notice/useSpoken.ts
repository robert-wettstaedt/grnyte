import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from 'react-native'

/** By then VoiceOver has moved its focus after a menu closed, which would cut the words off. */
const RESTED_MS = 1000

/** Has the screen reader read `words` once after they appear and once after each change, while `on`. Android's live
 *  region would stay silent here: TalkBack reads one only when it changes, not when it appears. */
export function useSpoken(words: string, on: boolean) {
  const last = useRef<string>(undefined)
  useEffect(() => {
    if (!on || last.current === words) return
    const timer = setTimeout(() => {
      last.current = words
      AccessibilityInfo.announceForAccessibility(words)
    }, RESTED_MS)
    return () => clearTimeout(timer)
  }, [words, on])
}
