import { changed } from '$lib/entities/event/changed'
import { formErrorKey } from './schemas'

const FIELD_CHANGED = new Set(['areas_fieldChanged', 'blocks_fieldChanged', 'routes_fieldChanged'])

type RefusedWrite = Record<string, unknown> & { was?: null | Record<string, unknown> }

/** A form's way out of a field conflict: `note` remembers the fields a save was refused over, `basis`
 *  then takes those from the device's copy (`current`, undefined while it is pending) so the next save replaces it. */
export function conflictBasis() {
  const clashed = new Set<string>()
  return {
    basis<T extends Record<string, unknown>>(seed: T, current: false | T | undefined): T {
      if (!current) return seed
      return {
        ...seed,
        ...Object.fromEntries([...clashed].filter((key) => key in current).map((key) => [key, current[key]])),
      }
    },
    note(cause: unknown): never {
      const body = (cause as { body?: { field?: null | string; message?: string } })?.body
      if (body?.field != null && FIELD_CHANGED.has(formErrorKey(body.message) ?? '')) clashed.add(body.field)
      throw cause
    },
  }
}

/** Per field named in `was`: stored equals `was` writes, stored equals the new value is already done, else a clash. */
export function fieldsToWrite<K extends string>(
  stored: Record<K, unknown>,
  values: Partial<Record<K, unknown>>,
  was: Partial<Record<K, unknown>>,
) {
  const writes: K[] = []
  const clashes: K[] = []
  for (const key of Object.keys(was) as K[]) {
    if (!changed(stored[key], was[key])) writes.push(key)
    else if (changed(stored[key], values[key])) clashes.push(key)
  }
  return { clashes, writes }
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
