import { keyOf, type PickerItem } from '../item'
import { inOrder, type Placed } from './placed'

/** The keys of both lists as one, the ones listed first before the others. */
export const keysOf = (pinned: readonly PickerItem[], items: readonly PickerItem[]): string[] => [
  ...new Set([...pinned, ...items].map(keyOf)),
]

/** Both lists in their placed order. A row in both stands once, with the ones listed first. */
export function listsOf(placed: Placed, pinned: readonly PickerItem[], items: readonly PickerItem[]) {
  const first = new Map(pinned.map((item) => [keyOf(item), item]))
  const others = new Map(items.filter((item) => !first.has(keyOf(item))).map((item) => [keyOf(item), item]))
  return { pinned: inOrder(placed, first), rest: inOrder(placed, others) }
}
