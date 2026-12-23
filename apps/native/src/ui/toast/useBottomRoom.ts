import { useSegments } from 'expo-router'
import { Platform } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useBarHidden } from '../../map/place/places'

const TAB_BAR_HEIGHT = 49

/** The room the system and the tab bar take at the bottom. An iPad has its tabs at the top. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on a simulator
export function useBottomRoom() {
  const { bottom } = useSafeAreaInsets()
  const inTabs = useSegments()[0] === '(tabs)'
  const hidden = useBarHidden()
  return bottom + (inTabs && !hidden && !(Platform.OS === 'ios' && Platform.isPad) ? TAB_BAR_HEIGHT : 0)
}
