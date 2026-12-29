import { changed } from '#entities/feed/event/changed'

/** The args of a refused edit: the fields that `was` names are the ones it changed. */
export type RefusedWrite = Record<string, unknown> & { was?: null | Record<string, unknown> }

/** The device's row with a refused edit group taken back: a field that still shows the refused value takes the one its
 *  oldest write replaced. One that shows another value was synced or changed since, and stays. */
export function beforeWrites<T extends Record<string, unknown>>(
  device: T,
  writes: readonly RefusedWrite[],
  keys: readonly (keyof T & string)[],
): T {
  const refused = restoreFields(device, writes, keys)
  const replaced = writes.map(({ was }) => ({ ...was, was })).reverse()
  return restoreFields(
    device,
    replaced,
    keys.filter((key) => !changed(device[key], refused[key])),
  )
}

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
