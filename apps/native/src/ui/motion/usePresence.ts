import { useState } from 'react'

type Kept = { id: number | string }
type Order = <T extends Kept>(held: readonly T[], items: readonly T[]) => T[]

const left = <T extends Kept>(held: readonly T[], items: readonly T[]) =>
  held.filter(({ id }) => !items.some((item) => item.id === id))

/** Oldest first, for ids that count up. */
export const byId: Order = (held, items) =>
  [...items, ...left(held, items)].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))

/** As `items` has them, and what has gone behind the one it stood behind. */
export const inPlace: Order = (held, items) => {
  const all = [...items]
  held.forEach((item, index) => {
    if (items.some(({ id }) => id === item.id)) return
    // The one before it is there already: it stays, or it went in a step ago.
    all.splice(all.findIndex(({ id }) => id === held[index - 1]?.id) + 1, 0, item)
  })
  return all
}

/** `items`, and the ones that have gone until `drop`, so that they can leave slowly. In the `order` given. */
export function usePresence<T extends Kept>(items: readonly T[], order: Order = byId) {
  const [held, setHeld] = useState(items)
  const gone = left(held, items)
  const all = order(held, items)
  if (all.length !== held.length || all.some((item, index) => item !== held[index])) setHeld(all)

  const drop = (id: T['id']) => setHeld((now) => now.filter((item) => item.id !== id))
  return { drop, present: all.map((item) => ({ item, leaving: gone.includes(item) })) }
}
