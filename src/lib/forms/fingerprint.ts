/** Hash a replacement-shaped form posts to prove what it replaces. One copy, because the browser
 *  and the server must agree forever. Callers sort with `<`, never `localeCompare`. */
export function fingerprint(canonical: string): string {
  // djb2, not a security boundary.
  let hash = 5381
  for (let index = 0; index < canonical.length; index += 1) {
    hash = ((hash * 33) ^ canonical.charCodeAt(index)) >>> 0
  }

  return hash.toString(36)
}

/** A list as it is ordered, such as a reorder's `was`: the ids top to bottom. */
export const orderFingerprint = (ids: readonly (number | string)[]) => fingerprint(ids.join(' '))

/** A reorder the order moved under since the device read it (`was`), unless it already stands as asked. `seen` is the
 *  list `was` hashed, `before` itself unless the device names the rows another way. */
export const orderChanged = (
  before: readonly (number | string)[],
  after: readonly (number | string)[],
  was: string | undefined,
  seen: readonly (number | string)[] = before,
) => !after.every((id, index) => id === before[index]) && was != null && orderFingerprint(seen) !== was
