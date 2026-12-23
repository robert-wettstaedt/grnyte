import { usePathname, useSegments } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { barRoom, barShape } from '../../shell/tabs'
import { useWindowSize } from '../../shell/useWindowSize'

export function useBottomRoom() {
  const { bottom } = useSafeAreaInsets()
  const shape = barShape({ ...useWindowSize(), pathname: usePathname() })
  const inTabs = useSegments()[0] === '(tabs)'
  return inTabs ? barRoom(shape, bottom) : bottom
}
