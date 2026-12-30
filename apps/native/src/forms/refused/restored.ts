import { beforeWrites, differs, restoreFields, restoreList, undone, type RefusedWrite } from '@grnyte/shared/forms/was'
import type { Conflict } from '@grnyte/shared/queue/queue'
import type { Choice } from '../conflict/choices'

/** The form's fields that are lists, each with what names an entry of it. */
export type Lists<Values> = {
  [Field in keyof Values]?: Values[Field] extends (infer Entry)[] ? (entry: Entry) => string : never
}

/** What an edit form starts with to show a refused edit again. */
export interface Restored<Values> {
  choices: readonly Choice[]
  /** What its save replaces. */
  seed: Values
  /** The refused values, on the row as it is on the device. */
  values: Values
}

/** A refused edit laid on its row, oldest write first, each in the form's own values. Of `lists` only the own additions and removals. */
export function restored<Values extends Record<string, unknown>>(
  row: { pending: null | number; values: Values },
  writes: readonly RefusedWrite[],
  conflicts: readonly Conflict[] = [],
  lists: Lists<Values> = {},
): Restored<Values> {
  const pending = row.pending === 1
  const fields = Object.keys(row.values).filter((field) => !(field in lists))
  const listsAfter = (group: readonly RefusedWrite[]) =>
    Object.fromEntries(
      Object.entries(lists).map(([field, id]) => [
        field,
        restoreList(row.values[field] as unknown[], group, field, id as (entry: unknown) => string),
      ]),
    )
  const values = { ...restoreFields(row.values, writes, fields), ...listsAfter(writes) }
  // Until the server's copy comes the row can show the refused value itself: a save would find nothing to send.
  const taken = pending ? fields : fields.filter((field) => row.values[field] === undefined)
  const seed = { ...beforeWrites(row.values, writes, taken), ...(pending && listsAfter(undone(writes))) }
  // Changed since the refusal, or named by a write that was refused unsent: the save would replace it without a word.
  const replaced = restoreFields(row.values, undone(writes), fields)
  const unnamed = fields.filter((field) => {
    const now = row.values[field]
    const named = conflicts.some((conflict) => conflict.field === field)
    return !named && now !== undefined && differs(now, replaced[field]) && differs(now, values[field])
  })
  const choices = [...conflicts, ...unnamed.map((field) => ({ at: null, by: null, field }))].map((conflict) => {
    const { field } = conflict
    const theirs = row.values[field]
    const choice = { ...conflict, again: false, mine: values[field], offline: true, picks: 0, was: seed[field] }
    // Taken back to the very value it shows, it is still the own one.
    return theirs === undefined || (pending && !differs(theirs, values[field])) ? choice : { ...choice, theirs }
  })
  return { choices, seed, values }
}
