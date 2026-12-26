import { useEffect, useRef } from 'react'
import { AccessibilityInfo } from 'react-native'
import type { ContentNoticeProps } from './props'

/** By then VoiceOver has moved its focus after a menu closed, which would cut the words off. */
const RESTED_MS = 1000

/** Has the screen reader read a notice once after it appears and once after each change, while `announce`. Android's live
 *  region would stay silent here: TalkBack reads one only when it changes, not when it appears. */
export function useSpoken({ announce = false, description, title }: Omit<ContentNoticeProps, 'icon'>) {
  const on = announce !== false
  const words = typeof announce === 'string' ? announce : title == null ? description : `${title}. ${description}`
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
