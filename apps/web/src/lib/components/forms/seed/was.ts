import { changed } from '@grnyte/shared/entities/feed/event/changed'

/** A save's scalar fields (design D1). Per field named in `was`: stored equals `was` writes, stored equals
 *  the new value is already done, else a conflict. A `was` equal to `stored` writes every field it names. */
export function fieldEdit<K extends string>(
  stored: Record<K, unknown>,
  next: Record<K, unknown>,
  was: Partial<Record<K, unknown>>,
) {
  const writes: K[] = []
  const conflicting: K[] = []
  for (const key of Object.keys(was) as K[]) {
    if (!changed(stored[key], was[key])) writes.push(key)
    else if (changed(stored[key], next[key])) conflicting.push(key)
  }
  const pick = (from: Record<K, unknown>) => Object.fromEntries(writes.map((key) => [key, from[key]]))
  return {
    conflicting,
    newEntity: pick(next),
    oldEntity: pick(stored),
    writes,
    wrote: (key: K) => writes.includes(key),
  }
}
