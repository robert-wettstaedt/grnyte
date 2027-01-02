import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/** Whether VoiceOver or TalkBack is on. */
export function useScreenReader() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    void AccessibilityInfo.isScreenReaderEnabled().then(setOn)
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setOn)
    return () => listener.remove()
  }, [])
  return on
}
