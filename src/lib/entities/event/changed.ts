/**
 * Whether a column moved.
 *
 * Only the ends are trimmed: a description resaved untouched reserialises with a trailing
 * newline that is not a real edit, and a SQL NULL vs. a form's '' are both "not set". Whitespace
 * INSIDE the value stays exact, since two trailing spaces are a markdown hard break and
 * collapsing them would drop a real change.
 *
 * Applied in JS rather than SQL: Postgres `btrim` strips spaces only and disagrees on the
 * trailing-newline case above, which is why `writeChanges` reads the stored rows back for it.
 * Shared with the client, so an edit form's `was` and the handler's compare agree.
 */
export function changed(before: unknown, after: unknown): boolean {
  const normalise = (value: unknown) => (value == null ? '' : String(value).trim())
  return normalise(before) !== normalise(after)
}
