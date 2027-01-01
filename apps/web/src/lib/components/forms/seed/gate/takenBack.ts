import type { Lists } from '@grnyte/shared/forms/takeOver'
import { beforeWrites, restoreList, undone, type RefusedWrite } from '@grnyte/shared/forms/was'

/** The row without its refused edits. Of a list only their own additions and removals go. */
export function takenBack<S extends Record<string, unknown>>(row: S, writes: RefusedWrite[], lists: Lists<S>): S {
  const fields = Object.keys(row).filter((field) => !(field in lists))
  const taken: Record<string, unknown> = { ...beforeWrites(row, writes, fields) }
  for (const [field, id] of Object.entries(lists)) {
    taken[field] = restoreList(row[field] as unknown[], undone(writes), field, id as (entry: unknown) => string)
  }
  return taken as S
}
