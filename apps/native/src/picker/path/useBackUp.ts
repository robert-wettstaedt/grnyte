import { NavigationContext } from 'expo-router/react-navigation'
import { use, useEffect, useEffectEvent } from 'react'
import { BackHandler, Platform } from 'react-native'

/** Android's back goes one step up inside the picker before it leaves: `up` answers whether it took the step. */
export function useBackUp(up: () => boolean) {
  // Absent outside a navigator, where the stories stand: `useIsFocused` would throw there.
  const page = use(NavigationContext)
  // A page under another one still hears back.
  const back = useEffectEvent(() => (page?.isFocused() ?? true) && up())
  useEffect(() => {
    if (Platform.OS !== 'android') return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => back())
    return () => listener.remove()
  }, [])
}
