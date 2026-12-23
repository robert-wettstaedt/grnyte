import { useEffect, useRef, type ComponentProps, type ComponentRef } from 'react'
import type { ScrollView } from 'react-native'

type List = Pick<ComponentProps<typeof ScrollView>, 'onContentSizeChange' | 'onScroll' | 'onScrollBeginDrag' | 'ref'>

/** For one list that shows several places in turn: a new one starts at its top, and one gone back to where it was left. */
export function useKeptScroll(id: number): List {
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const kept = useRef(new Map<number, number>())
  /** Until a finger moves it, the list goes there again with every change of its content, which loads after it shows. */
  const held = useRef(true)
  useEffect(() => {
    held.current = true
    list.current?.scrollTo({ animated: false, y: kept.current.get(id) ?? 0 })
  }, [id])
  return {
    onContentSizeChange: () => {
      if (held.current) list.current?.scrollTo({ animated: false, y: kept.current.get(id) ?? 0 })
    },
    onScroll: ({ nativeEvent }) => {
      if (!held.current) kept.current.set(id, nativeEvent.contentOffset.y)
    },
    onScrollBeginDrag: () => {
      held.current = false
    },
    ref: list,
  }
}
