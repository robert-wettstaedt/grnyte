import { useEffect } from 'react'
import { AccessibilityInfo } from 'react-native'

/** Reads a floating message out when it appears or changes: the screen reader's focus is elsewhere. */
export function useAnnounce(text: string | undefined) {
  useEffect(() => {
    if (text != null) AccessibilityInfo.announceForAccessibility(text)
  }, [text])
}
