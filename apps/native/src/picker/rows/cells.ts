import { keyOf, type PickerItem } from '../item'

export type Cell =
  | {
      /** The first of a group that follows another: it keeps a distance. */
      apart: boolean
      /** Its place in its group. Part of the cell: FlashList does not draw a row again when only its index changes. */
      first: boolean
      /** Nothing while it loads. */
      item: PickerItem | undefined
      key: string
      last: boolean
      type: 'row'
    }
  | { key: string; title: string; type: 'heading' }

interface Lists {
  /** Listed first, under `pinnedLabel`. */
  pinned: readonly PickerItem[]
  pinnedLabel?: string
  rest: readonly PickerItem[]
}

const group = (items: readonly (PickerItem | undefined)[], apart: boolean): Cell[] =>
  items.map((item, index) => ({
    apart: apart && index === 0,
    first: index === 0,
    item,
    key: item ? keyOf(item) : `loading-${index}`,
    last: index === items.length - 1,
    type: 'row',
  }))

/** The rows of one list: the ones listed first under their heading, then the others as a group of their own. A row in
 *  both stands once, with the first. */
export function cellsOf({ pinned, pinnedLabel, rest }: Lists): Cell[] {
  const first = new Set(pinned.map(keyOf))
  const others = rest.filter((item) => !first.has(keyOf(item)))
  const heading: Cell[] =
    pinned.length > 0 && pinnedLabel ? [{ key: 'heading', title: pinnedLabel, type: 'heading' }] : []
  return [...heading, ...group(pinned, false), ...group(others, pinned.length > 0)]
}

/** Rows in place of a level that is loading. */
export const loadingCells = (count: number): Cell[] => group(Array.from({ length: count }), false)
