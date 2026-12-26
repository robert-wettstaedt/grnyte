import { useEffect, useRef, useState } from 'react'
import type { FlatList, HostInstance, NativeScrollEvent, NativeSyntheticEvent } from 'react-native'
import { landing } from './landing'

/** How often a row that is not laid out yet is looked for, 50 ms apart. */
const TRIES = 40
/** How long a row is held where it was brought, in ms: on a pushed page iOS adds its bars late and moves the content. */
const HOLD = 1000

/**
 * Scrolls a list to the row with `key`, once and without motion. `index` is where it is now, -1 while it is absent.
 * The row takes `row` as its ref. `bars` is the room iOS adds around the content, which scrolling from code ignores.
 */
export function useBringIntoView<T>(key: string | undefined, index: number, bars: { bottom: number; top: number }) {
  const list = useRef<FlatList<T>>(null)
  const row = useRef<HostInstance>(null)
  const brought = useRef<string>(undefined)
  const touched = useRef<string>(undefined)
  const found = useRef(false)
  const aim = useRef<number>(undefined)
  const heldUntil = useRef(0)
  const { bottom, top } = bars
  // iOS reports the height of its top bar after the first rows are there: the row is brought once more then.
  const goal = `${key} ${top} ${bottom}`
  const [last, setLast] = useState({ goal, tries: 0 })
  const tries = last.goal === goal ? last.tries : 0
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its story is checked on devices
  useEffect(() => {
    if (index < 1 || brought.current === goal || touched.current === key) return
    const view = list.current?.getNativeScrollRef() as HostInstance | null | undefined
    const content = view?.firstElementChild?.getBoundingClientRect()
    const place = row.current?.getBoundingClientRect()
    if (view != null && content != null && place != null) {
      const offset = landing(
        { content: content.height, row: place.top - content.top, view: view.getBoundingClientRect().height },
        { bottom, top },
      )
      // A list that never left its start is placed by iOS, whenever its bars come.
      if (aim.current != null || offset > -top) {
        aim.current = offset
        list.current?.scrollToOffset({ animated: false, offset })
      }
    } else {
      aim.current = 0
      list.current?.scrollToIndex({ animated: false, index })
    }
    // Once more after it was found: the rows below it come later, and until then it stays at the very bottom.
    const twice = tries > 0 && found.current && place != null
    found.current = place != null && !twice
    if (twice || tries >= TRIES) {
      brought.current = goal
      heldUntil.current = place == null ? 0 : performance.now() + HOLD
      return
    }
    const next = setTimeout(() => setLast({ goal, tries: tries + 1 }), 50)
    return () => clearTimeout(next)
  }, [bottom, goal, index, key, top, tries])
  /** A list only scrolls to rows it has laid out: down to its last one, which lays out more. */
  const onScrollToIndexFailed = ({ highestMeasuredFrameIndex: last }: { highestMeasuredFrameIndex: number }) => {
    if (last > 0) list.current?.scrollToIndex({ animated: false, index: last })
  }
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent
    // The rows can have become fewer since: never past the new end.
    const end = Math.max(-top, contentSize.height - layoutMeasurement.height + bottom)
    const offset = Math.min(aim.current ?? contentOffset.y, end)
    if (performance.now() < heldUntil.current && Math.abs(contentOffset.y - offset) > 1)
      list.current?.scrollToOffset({ animated: false, offset })
  }
  /** The list belongs to the finger from then on. */
  const onTouch = () => {
    touched.current = key
    heldUntil.current = 0
  }
  return {
    list: {
      onScroll,
      onScrollBeginDrag: onTouch,
      onScrollToIndexFailed,
      onTouchStart: onTouch,
      ref: list,
      scrollToOverflowEnabled: true,
    },
    row,
  }
}
