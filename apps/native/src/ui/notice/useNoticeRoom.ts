import { Platform } from 'react-native'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'

/** As high as what shows of a list, so its notice stands in the middle. On iOS `flexGrow` would count the bars in. */
export function useNoticeRoom() {
  const bars = useSafeAreaInsets()
  const { height } = useSafeAreaFrame()
  return Platform.OS === 'ios' ? { minHeight: height - bars.top - bars.bottom } : { flexGrow: 1 }
}
