import { useRef, useState } from 'react'
import { Platform, type FlatList, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReducedMotion } from '../../loading/reducedMotion'
import type { Item } from './items'

/** This close to the top counts as there. */
const NEAR = 8

/** Whether a list is at its top, and the way there. Call it inside the page's own `SafeAreaProvider`. */
export function useTop() {
  const list = useRef<FlatList<Item>>(null)
  const still = useReducedMotion()
  const insets = useSafeAreaInsets()
  // On iOS the content starts below the bars, at a negative offset. From further down the large title stays folded, as
  // it does after a second tap on the tab.
  const top = Platform.OS === 'ios' ? -insets.top : 0
  // Where the list stands, at most `NEAR + 1`: scrolling on from there does not draw the page again. Compared here, as a
  // phone that is turned moves the list before the new insets arrive.
  const [offset, setOffset] = useState(-Infinity)
  const away = offset > top + NEAR
  const [wanted, setWanted] = useState(false)
  /** The list belongs to the finger from then on. */
  const onTouch = () => setWanted(false)
  return {
    /** For a list without entries, or a new one in its place: it stands at its top and tells nobody. */
    atTop: () => setOffset(-Infinity),
    away,
    list: {
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
        setOffset(Math.min(nativeEvent.contentOffset.y, NEAR + 1)),
      onScrollBeginDrag: onTouch,
      // On Android a finger does not stop this scroll before it drags.
      onTouchStart: Platform.OS === 'ios' ? onTouch : undefined,
      ref: list,
      scrollEventThrottle: 16,
      // Or iOS stops at 0, below its bars.
      scrollToOverflowEnabled: true,
    },
    toTop: () => {
      setWanted(true)
      if (away) list.current?.scrollToOffset({ animated: !still, offset: top })
    },
    /** For the render: calls `then` once, when the reader asked for the top and is there. */
    whenReached: (then: () => void) => {
      if (!wanted || away) return
      setWanted(false)
      then()
    },
  }
}
