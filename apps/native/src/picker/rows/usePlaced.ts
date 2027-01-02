import { useState } from 'react'
import type { PickerItem } from '../item'
import { keysOf, listsOf } from './lists'
import { placedFor } from './placed'

/** Both lists of one level or search text (`scope`), each row in the place it first showed at. */
export function usePlaced(scope: string, pinned: readonly PickerItem[], items: readonly PickerItem[]) {
  const keys = keysOf(pinned, items)
  const [placed, setPlaced] = useState(() => placedFor(undefined, scope, keys))
  const next = placedFor(placed, scope, keys)
  if (next !== placed) setPlaced(next)
  return listsOf(next, pinned, items)
}
