import { useSegments } from 'expo-router'
import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const TAB_BAR_HEIGHT = 49

/** The room the system and the tab bar take at the bottom. An iPad has its tabs at the top. */
export function useBottomRoom() {
  const { bottom } = useSafeAreaInsets()
  const inTabs = useSegments()[0] === '(tabs)'
  return bottom + (inTabs && !(Platform.OS === 'ios' && Platform.isPad) ? TAB_BAR_HEIGHT : 0)
}
