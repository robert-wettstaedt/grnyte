/** Which rows are new since `before`. Undefined where nothing moves: the place opens, or its rows stay as they are. */
export function arrivals(keys: readonly string[], before: readonly string[]): ReadonlySet<string> | undefined {
  if (before.length === 0 || sameKeys(keys, before)) return undefined
  return new Set(keys.filter((key) => !before.includes(key)))
}

export const sameKeys = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((key, index) => key === b[index])
