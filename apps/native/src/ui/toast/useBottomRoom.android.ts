import { usePathname, useSegments } from 'expo-router'
import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { barRoom, barShape } from '../../shell/tabs'

export function useBottomRoom() {
  const { bottom } = useSafeAreaInsets()
  const { height, width } = useWindowDimensions()
  const shape = barShape({ height, pathname: usePathname(), width })
  const inTabs = useSegments()[0] === '(tabs)'
  return inTabs ? barRoom(shape, bottom) : bottom
}
