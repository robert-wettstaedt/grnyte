import { useState } from 'react'

/** `items`, and the ones that have gone until `drop`, so that they can slide out. Oldest first. */
export function usePresence<T extends { id: number }>(items: readonly T[]) {
  const [held, setHeld] = useState(items)
  const gone = held.filter(({ id }) => !items.some((item) => item.id === id))
  const all = [...items, ...gone].sort((a, b) => a.id - b.id)
  if (all.length !== held.length || all.some((item, index) => item !== held[index])) setHeld(all)

  const drop = (id: number) => setHeld((now) => now.filter((item) => item.id !== id))
  return { drop, present: all.map((item) => ({ item, leaving: gone.includes(item) })) }
}
