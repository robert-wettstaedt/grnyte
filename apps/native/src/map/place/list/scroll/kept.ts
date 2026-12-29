import type { FlashListRef } from '@shopify/flash-list'
import type { NativeScrollEvent } from 'react-native'
import type { Cell } from '../cells'

/** Where a list was left: by the row at its top edge, or by its offset alone where it stands at its head. */
export interface Kept {
  row?: KeptRow
  y: number
}

export interface KeptRow {
  /** The height of all that stands above the rows. */
  head: number
  index: number
  key: string
  /** How far the list was scrolled into it. */
  within: number
}

export type List = Pick<FlashListRef<Cell>, 'computeVisibleIndices' | 'getFirstItemOffset' | 'getLayout'> & {
  props: Pick<FlashListRef<Cell>['props'], 'data'>
}

/** The row, or the one in its place once it is gone. Not past the end, where FlashList throws. Without any rows the former
 *  index: FlashList decides before it has them whether it starts further down. */
export function indexOf(keys: readonly string[], { index, key }: Pick<KeptRow, 'index' | 'key'>) {
  const now = keys.indexOf(key)
  if (now >= 0) return now
  return keys.length === 0 ? index : Math.min(index, keys.length - 1)
}

export function keep(list: List, y: number): Kept {
  const index = list.computeVisibleIndices().startIndex
  const key = list.props.data?.[index]?.link.key
  const head = list.getFirstItemOffset()
  const within = y - head - (list.getLayout(index)?.y ?? 0)
  return key != null && within >= 0 ? { row: { head, index, key, within }, y } : { y }
}

/** By the row, whose own offset changes once the rows above it have their real heights. */
export function offsetOf(list: List, kept?: Kept) {
  const { row, y = 0 } = kept ?? {}
  const keys = list.props.data?.map(({ link }) => link.key) ?? []
  const top = row && keys.length > 0 ? list.getLayout(indexOf(keys, row)) : undefined
  return row && top ? list.getFirstItemOffset() + top.y + row.within : y
}

/** Whether the list stands at one of `offsets`, or as near as its content reaches so far. */
export const isAt = (
  {
    contentOffset,
    contentSize,
    layoutMeasurement,
  }: Pick<NativeScrollEvent, 'contentOffset' | 'contentSize' | 'layoutMeasurement'>,
  offsets: readonly number[],
) => {
  const end = Math.max(0, contentSize.height - layoutMeasurement.height)
  return offsets.some((offset) => Math.abs(contentOffset.y - Math.min(offset, end)) <= 1)
}
