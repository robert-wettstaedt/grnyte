import { setStringAsync } from 'expo-clipboard'
import { useEffect, useState } from 'react'
import { AccessibilityInfo, Platform } from 'react-native'
import { copied as tapped } from '../feedback/haptics'

/** Milliseconds the confirmation shows, as in the web app. */
const SHOWN = 1500

/** Copies a text and says so for a moment. `said` is for VoiceOver: Android confirms a copy itself. */
export function useCopy(said: string) {
  // Counted, so that a second copy starts the moment anew.
  const [copies, setCopies] = useState(0)
  useEffect(() => {
    if (copies === 0) return
    const timer = setTimeout(() => setCopies(0), SHOWN)
    return () => clearTimeout(timer)
  }, [copies])

  const copy = async (text: string) => {
    tapped()
    try {
      await setStringAsync(text)
    } catch {
      return
    }
    setCopies((count) => count + 1)
    if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(said)
  }
  return { copied: copies > 0, copy }
}
