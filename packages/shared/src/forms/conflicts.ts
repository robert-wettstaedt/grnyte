import type { Conflict } from '#queue/queue'

/** A kept `Conflict[]`, stored as JSON text. */
export const parseConflicts = (text: null | string | undefined): Conflict[] | undefined =>
  text == null ? undefined : (JSON.parse(text) as Conflict[])

/** The conflicts of a form once another save of it was refused: the later one of a field counts. */
export const joinConflicts = <C extends Conflict>(held: readonly C[], fresh: readonly C[]): C[] => [
  ...held.filter((kept) => !fresh.some((next) => next.field === kept.field && next.line === kept.line)),
  ...fresh,
]

/** What a save replaces, past a conflict: each conflicting field from the row as it is `stored` now. Mine then writes
 *  over theirs, and Theirs sends nothing. */
export const conflictBasis = <T extends Record<string, unknown>>(
  seed: T,
  stored: Record<string, unknown>,
  conflicts: readonly Conflict[],
): T => ({
  ...seed,
  ...Object.fromEntries(
    conflicts.flatMap(({ field, line }) => (line == null && field in stored ? [[field, stored[field]]] : [])),
  ),
})

/** Whether a field shows their version: by content, and nothing set is an empty text. */
export const isTheirs = (value: unknown, theirs: unknown) =>
  JSON.stringify(value ?? '') === JSON.stringify(theirs ?? '')
