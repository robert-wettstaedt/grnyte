import type { FlashListRef } from '@shopify/flash-list'
import { useEffect, useEffectEvent, useInsertionEffect, useRef, useState, type RefObject } from 'react'
import { Platform, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import type { Cell } from '../cells'
import { isAt, keep, offsetOf, type Kept } from './kept'

/** A place's list starts at its top, and where it was left once gone back to: from another place, or from a page, for which
 *  the whole sheet goes. */
export function useKeptScroll(id: number, scrolls: RefObject<Map<number, Kept>>) {
  const list = useRef<FlashListRef<Cell>>(null)
  const start = () => ({ free: false, id, kept: scrolls.current.get(id), settled: false })
  // Only a new list draws the rows there first. Android's one list goes there by `restore`, and needs all rows for it.
  const [visit, setVisit] = useState(start)
  if (visit.id !== id) setVisit(start())
  useEffect(() => {
    const wait = setTimeout(() => setVisit((now) => ({ ...now, settled: true })), 1000)
    return () => clearTimeout(wait)
  }, [id])
  /** Until the reader moves it, the list goes there again with every change of its content, which loads after it shows. */
  const held = useRef(true)
  /** Where it was sent in this visit. A busy app hears of an earlier one after the next. */
  const sent = useRef<number[]>([])
  const target = () => (list.current ? offsetOf(list.current, scrolls.current.get(id)) : 0)
  const send = (offset: number) => {
    sent.current.push(offset)
    list.current?.scrollToOffset({ animated: false, offset })
  }
  const letGo = () => {
    held.current = false
  }
  /** Hands the list over to the reader, and to FlashList's own correction. */
  const free = () => {
    letGo()
    if (!visit.free) setVisit((now) => ({ ...now, free: true }))
  }
  // Or FlashList would make up for all that moved while its correction was off.
  useInsertionEffect(() => {
    if (visit.free) list.current?.prepareForLayoutAnimationRender()
  }, [visit.free])
  const open = useEffectEvent(() => {
    held.current = true
    sent.current = []
    send(target())
  })
  useEffect(() => open(), [id])
  return {
    /** Whether the reader has moved the list, or its rows have changed. */
    free: visit.free,
    kept: visit.kept,
    letGo,
    // Also to the same offset: the content may only reach there now. The top it always reaches.
    onContentSizeChange: () => {
      const offset = target()
      if (held.current && offset > 0) send(offset)
    },
    // fallow-ignore-next-line complexity -- CRAP only: no hook runner; its rule is `isAt`, the rest is checked on devices
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      // Neither system tells a drag for a screen reader, nor iOS for a tap on the status bar. Android's one list still
      // hears the scroll of the last place at first.
      const heard = Platform.OS === 'ios' || visit.settled
      if (held.current && (!heard || isAt(nativeEvent, [target(), ...sent.current]))) return
      free()
      if (list.current) scrolls.current.set(id, keep(list.current, nativeEvent.contentOffset.y))
    },
    onScrollBeginDrag: free,
    ref: list,
    /** After each commit. To the same offset only while the list still settles, where FlashList sends it too: later a
     *  screen reader may have scrolled. */
    // fallow-ignore-next-line complexity -- CRAP only: no hook runner; its rule is `isAt`, the rest is checked on devices
    restore: () => {
      if (!held.current) return free()
      const offset = target()
      if (offset !== sent.current.at(-1) || (offset > 0 && !visit.settled)) send(offset)
    },
    /** What a list that comes back keeps free at first: iOS tells the tiles' height only after they show, and Android
     *  scrolls no further than there is content, which is before the rows are in it. */
    room: visit.settled ? undefined : visit.kept,
  }
}
