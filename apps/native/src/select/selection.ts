// The ticks of a list in select mode, as the PWA's `selection.svelte.ts`. Ticks are the rows' numbers.

/** The ticks with `id` ticked, or unticked if it was. */
export const toggled = (ids: readonly number[], id: number): number[] =>
  ids.includes(id) ? ids.filter((ticked) => ticked !== id) : [...ids, id]

/** The ticked rows that are still in the list, in its order. */
export const pickedOf = (ids: readonly number[], rows: readonly number[]): number[] =>
  rows.filter((row) => ids.includes(row))

/** Rows were ticked and none of them is left: they moved away. `rows` is absent until the list is read. */
export const gone = (ids: readonly number[], rows: readonly number[] | undefined): boolean =>
  rows != null && ids.length > 0 && pickedOf(ids, rows).length === 0

/** "Select all" ticks every row. Pressed with all of them ticked, it unticks them. */
export const allOrNone = (ids: readonly number[], rows: readonly number[]): number[] =>
  isAll(ids, rows) ? [] : [...rows]

export const isAll = (ids: readonly number[], rows: readonly number[]): boolean =>
  rows.length > 0 && rows.every((row) => ids.includes(row))

/** The list that is in select mode: the visit whose place holds it, and its ticks. */
export interface Selection {
  ids: number[]
  visit: number
}

/** What one visit's list shows of the selection. `ended`: every ticked row has left it, as after a move. */
export function stateOf(selection: Selection | undefined, visit: number, rows: readonly number[] | undefined) {
  const ids = selection?.visit === visit ? selection.ids : undefined
  const ended = ids != null && gone(ids, rows)
  const active = ids != null && !ended
  const picked = active ? pickedOf(ids, rows ?? []) : []
  return { active, allTicked: active && isAll(ids, rows ?? []), ended, ids: ids ?? [], picked }
}
