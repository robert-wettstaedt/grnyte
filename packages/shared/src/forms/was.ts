import { changed } from '#entities/feed/event/changed'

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
