/** An area's block order after a move into it: moved blocks last, or an Undo's `restoreOrder` first, with anything
 *  added since keeping its place after them. The server and the device both renumber by it. */
export function destinationOrder<Id>(staying: readonly Id[], moved: readonly Id[], restoreOrder?: readonly Id[]): Id[] {
  const target = restoreOrder == null ? [...staying, ...moved] : [...restoreOrder, ...staying, ...moved]
  return [...new Set(target)].filter((id) => staying.includes(id) || moved.includes(id))
}

/** An area's order after a reorder naming `submitted`, which may be only some of it: those take the slots they held,
 *  in the order given; everything else keeps its own. The server and the device both renumber by it. */
export function reorderedSlots<Id>(before: readonly Id[], submitted: readonly Id[]): Id[] {
  const queue = [...new Set(submitted)].filter((id) => before.includes(id))
  const named = new Set(queue)
  return before.map((id) => (named.has(id) ? queue.shift()! : id))
}
