import { changed } from '#entities/feed/event/changed'

/** The args of a refused edit: the fields that `was` names are the ones it changed. */
export type RefusedWrite = Record<string, unknown> & { was?: null | Record<string, unknown> }

/** The device's row with a refused edit group taken back: a field that still shows the refused value, or is not known
 *  (`undefined`), takes the one its oldest write replaced. Any other was synced or changed since, and stays. */
export function beforeWrites<T extends Record<string, unknown>>(
  device: T,
  writes: readonly RefusedWrite[],
  keys: readonly (keyof T & string)[],
): T {
  const refused = restoreFields(device, writes, keys)
  return restoreFields(
    device,
    undone(writes),
    keys.filter((key) => device[key] === undefined || !differs(device[key], refused[key])),
  )
}

const comparable = (value: unknown) => (typeof value === 'object' && value != null ? JSON.stringify(value) : value)

/** As `changed`, which reads any two objects as the same text: a location is compared by its JSON. */
export const differs = (before: unknown, after: unknown) => changed(comparable(before), comparable(after))

/** A refused edit group laid on the device's row: each field a write changed takes its value, newest last. */
export function restoreFields<T extends Record<string, unknown>>(
  device: T,
  writes: readonly RefusedWrite[],
  keys: readonly (keyof T & string)[],
): T {
  const restored = { ...device }
  for (const write of writes) {
    for (const key of keys) if (key in (write.was ?? {})) restored[key] = write[key] as T[typeof key]
  }
  return restored
}

/** As `restoreFields` for a list: each write's own adds and removes, applied to the device's list. */
export function restoreList<V>(
  device: V[],
  writes: readonly RefusedWrite[],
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

/** The edit group turned around, to take it back: newest first, each write's old and new values swapped. */
export const undone = (writes: readonly RefusedWrite[]): RefusedWrite[] =>
  writes
    .map((write) => ({
      ...write.was,
      was: Object.fromEntries(Object.keys(write.was ?? {}).map((key) => [key, write[key]])),
    }))
    .reverse()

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
