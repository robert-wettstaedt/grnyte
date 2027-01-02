/** The keys of one level or search text, in the order they first showed. */
export interface Placed {
  keys: readonly string[]
  scope: string
}

/** Rows that show keep their place while more sync in, so a tap never lands on one that moved: new keys follow the
 *  placed ones, and one that left keeps its place for its return. Another `scope` places anew. */
export function placedFor(before: Placed | undefined, scope: string, keys: readonly string[]): Placed {
  const kept = before?.scope === scope ? before.keys : []
  const seen = new Set(kept)
  const added = keys.filter((key) => !seen.has(key))
  if (before && before.scope === scope && added.length === 0) return before
  return { keys: [...kept, ...added], scope }
}

/** The rows that are there, in their placed order. */
export const inOrder = <Row>(placed: Placed, rows: ReadonlyMap<string, Row>): Row[] =>
  placed.keys.flatMap((key) => rows.get(key) ?? [])
