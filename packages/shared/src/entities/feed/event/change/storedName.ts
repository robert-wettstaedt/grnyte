/** Kept in history instead of a name for a row that had none, so that "Unnamed" is worded in the reader's language. */
export const NAMELESS = '\u0001'

/** A stored name as it is read. `nameOf` words a missing one, a block's by its `order`. */
export function readStoredName(value: string | undefined, nameOf: (order?: number) => string): string | undefined {
  if (value == null || !value.startsWith(NAMELESS)) return value
  const order = value.slice(NAMELESS.length)
  return nameOf(order === '' ? undefined : Number(order))
}
