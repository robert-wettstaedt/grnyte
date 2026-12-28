import { useEffect, useRef, type ComponentProps, type ComponentRef } from 'react'
import { Platform, type NativeScrollEvent, type ScrollView } from 'react-native'
import { usePlacesOpen } from './places'

type List = Pick<ComponentProps<typeof ScrollView>, 'onContentSizeChange' | 'onScroll' | 'onScrollBeginDrag' | 'ref'>

/** A place's list starts at its top, and where it was left once gone back to: from another place, or from a page, for which
 *  the whole sheet goes. */
export function useKeptScroll(id: number): List {
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const { scrolls } = usePlacesOpen()
  /** Until the reader moves it, the list goes there again with every change of its content, which loads after it shows. */
  const held = useRef(true)
  useEffect(() => {
    held.current = true
    list.current?.scrollTo({ animated: false, y: scrolls.current.get(id) ?? 0 })
  }, [id, scrolls])
  return {
    onContentSizeChange: () => {
      if (held.current) list.current?.scrollTo({ animated: false, y: scrolls.current.get(id) ?? 0 })
    },
    onScroll: ({ nativeEvent }) => {
      if (movedAway(nativeEvent, scrolls.current.get(id) ?? 0)) held.current = false
      if (!held.current) scrolls.current.set(id, nativeEvent.contentOffset.y)
    },
    onScrollBeginDrag: () => {
      held.current = false
    },
    ref: list,
  }
}

/** Whether the reader moved the list from where it was sent, or from as near as its content reaches so far. For iOS, which
 *  tells no drag for VoiceOver or a tap on the status bar: Android's one list still hears the scroll of the last place. */
const movedAway = ({ contentOffset, contentSize, layoutMeasurement }: NativeScrollEvent, y: number) =>
  Platform.OS === 'ios' &&
  Math.abs(contentOffset.y - Math.min(y, Math.max(0, contentSize.height - layoutMeasurement.height))) > 1
