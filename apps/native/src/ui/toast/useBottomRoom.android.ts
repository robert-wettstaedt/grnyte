import { useSegments } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useBarHidden } from '../../map/place/places'
import { barRoom, barShape } from '../../shell/tabs'
import { useWindowSize } from '../../shell/useWindowSize'

export function useBottomRoom() {
  const { bottom } = useSafeAreaInsets()
  const shape = barShape(useWindowSize())
  const inTabs = useSegments()[0] === '(tabs)'
  const hidden = useBarHidden()
  return inTabs && !hidden ? barRoom(shape, bottom) : bottom
}
