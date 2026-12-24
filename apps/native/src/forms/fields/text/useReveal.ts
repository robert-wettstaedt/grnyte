import { NavigationContext } from 'expo-router/react-navigation'
import { use, useEffect, useState } from 'react'
import { AppState } from 'react-native'

/** Whether a password shows as text. It hides again when its page is left or the app is. */
export function useReveal() {
  const [shown, setShown] = useState(false)
  // Absent outside a navigator, where the profile step and the stories stand.
  const page = use(NavigationContext)
  useEffect(() => {
    const hide = () => setShown(false)
    const app = AppState.addEventListener('change', (state) => state !== 'active' && hide())
    const left = page?.addListener('blur', hide)
    return () => {
      app.remove()
      left?.()
    }
  }, [page])
  return [shown, setShown] as const
}
