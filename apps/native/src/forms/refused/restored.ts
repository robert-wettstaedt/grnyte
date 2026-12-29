import { changed } from '@grnyte/shared/entities/feed/event/changed'
import { beforeWrites, restoreFields, type RefusedWrite } from '@grnyte/shared/forms/was'
import type { Conflict } from '@grnyte/shared/queue/queue'
import type { Choice } from '../conflict/choices'

/** What an edit form starts with to show a refused edit again. */
export interface Restored<Values> {
  choices: readonly Choice[]
  /** What its save replaces. */
  seed: Values
  /** The refused values, on the row as it is on the device. */
  values: Values
}

/** A refused edit laid on its row, oldest write first, each in the form's own values. */
export function restored<Values extends Record<string, unknown>>(
  row: { pending: null | number; values: Values },
  writes: readonly RefusedWrite[],
  conflicts: readonly Conflict[] = [],
): Restored<Values> {
  const fields = Object.keys(row.values)
  const values = restoreFields(row.values, writes, fields)
  // Until the server's copy comes the row can show the refused value itself: a save would find nothing to send.
  const seed = row.pending === 1 ? beforeWrites(row.values, writes, fields) : row.values
  const choices = conflicts.map((conflict) => {
    const { field } = conflict
    const theirs = row.values[field]
    const choice = { ...conflict, again: false, mine: values[field], offline: true, picks: 0, was: seed[field] }
    // Taken back to the very value it shows, it is still the own one.
    return row.pending === 1 && !changed(theirs, values[field]) ? choice : { ...choice, theirs }
  })
  return { choices, seed, values }
}
