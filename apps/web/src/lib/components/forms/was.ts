import { changed } from '$lib/entities/feed/event/change/changed'

/** Who last changed a field a refusal names, and when; null where no logged change says (design D8). */
export type Conflict = { at: null | string; by: null | number; field: string; line?: number }

/** A kept `Conflict[]`, stored as JSON text. */
export const parseConflicts = (text: null | string | undefined): Conflict[] | undefined =>
  text == null ? undefined : (JSON.parse(text) as Conflict[])

export type RefusedWrite = Record<string, unknown> & { was?: null | Record<string, unknown> }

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

/** A refused edit group laid on the device's row: each field a write changed takes its value, newest last. */
export function restoreFields<T extends Record<string, unknown>>(
  device: T,
  writes: RefusedWrite[],
  keys: readonly (keyof T & string)[],
): T {
  const restored = { ...device }
  for (const write of writes) {
    for (const key of keys) if (key in (write.was ?? {})) restored[key] = write[key] as T[typeof key]
  }
  return restored
}

/** As {@link restoreFields} for a list: each write's own adds and removes, applied to the device's list. */
export function restoreList<V>(
  device: V[],
  writes: RefusedWrite[],
  key: string,
  id: (value: V) => string = String,
): V[] {
  let restored = [...device]
  for (const write of writes) {
    const next = (write[key] ?? []) as V[]
    const was = write.was?.[key] as undefined | V[]
    if (was == null) continue
    const wasIds = was.map(id)
    const nextIds = next.map(id)
    restored = [
      ...restored.filter((value) => !wasIds.includes(id(value)) || nextIds.includes(id(value))),
      ...next.filter((value) => !wasIds.includes(id(value)) && !restored.some((kept) => id(kept) === id(value))),
    ]
  }
  return restored
}

/** The seeded values of the fields an edit changed: what its save replaces (design D1). */
export function wasOf<K extends string, T extends Record<K, unknown>>(
  seed: T,
  values: Partial<Record<K, unknown>>,
  keys: readonly K[],
) {
  const was: Partial<Pick<T, K>> = {}
  for (const key of keys) if (changed(seed[key], values[key])) was[key] = seed[key]
  return was
}
