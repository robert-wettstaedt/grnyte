/** A place's data, `null` once it is certain that it is gone, `undefined` while that is open: also after a read that
 *  failed. While the place is read again, `last` still stands for it, but never for the next place. `held`: its row is
 *  on the device under another number, so a read that finds nothing is only early. */
export function decided<Value>(
  key: string,
  read: { answered: boolean; held?: boolean; synced: boolean },
  value: undefined | Value,
  last?: { key: string; value: Value },
): null | undefined | Value {
  const kept = last?.key === key ? last.value : undefined
  // `value` may still be the last place's, after a failure too.
  if (!read.answered) return kept
  return value ?? (read.held ? kept : undefined) ?? (read.synced ? null : undefined)
}
