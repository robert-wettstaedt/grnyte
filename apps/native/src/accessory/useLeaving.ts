import { useNavigation, useNavigationContainerRef, type NativeStackNavigationProp } from 'expo-router'
import { useEffect, useState } from 'react'
import { isCovered } from './topOfTab'

/** Whether the page is on its way out of its tab: from the start of the way, which can still be taken back. The router
 *  hears of a swipe or the back button only at its end. */
export function useLeaving() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>()
  const root = useNavigationContainerRef()
  const [leaving, setLeaving] = useState(false)
  useEffect(() => {
    // iOS says `closing` of a page that another one covers, too.
    const move = ({ data }: { data: { closing: boolean } }) =>
      setLeaving(data.closing && !isCovered(root.getRootState()))
    const stops = [
      navigation.addListener('transitionStart', move),
      navigation.addListener('transitionEnd', move),
      // All that a swipe sends when it is taken back.
      navigation.addListener('gestureCancel', () => setLeaving(false)),
    ]
    return () => stops.forEach((stop) => stop())
  }, [navigation, root])
  return leaving
}
