import { takeOver, type Lists } from '@grnyte/shared/forms/takeOver'

/** Where an edit form starts from, moved along with what it took over. */
export interface Taken<Values> {
  /** How often each field was taken over. */
  counts: Partial<Record<string, number>>
  /** The values it opened with. A refused edit's differ from `seed`. */
  opened: Values
  /** What the next save replaces. */
  seed: Values
}

/** By field: another one means that its value came from outside, and fades. There from the start, as one that appears does not. */
export type Versions<Values> = { [Field in keyof Values]?: string }

interface Form<Values> {
  lists?: Lists<Values>
  stays: (field: string) => boolean
  stored: Values
  values: Values
}

/** The form's next start and what changes in its values, or nothing where it shows all of `stored` already. */
export function take<Values extends Record<string, unknown>>(
  { counts, opened, seed }: Taken<Values>,
  { lists, stays, stored, values }: Form<Values>,
): undefined | { change: Partial<Values>; taken: Taken<Values> } {
  const next = takeOver({ lists, seed, stays, stored, values })
  const shown = Object.keys(stored).filter((field) => next.values[field] !== values[field])
  const moved = Object.keys(stored).filter((field) => shown.includes(field) || next.seed[field] !== seed[field])
  if (moved.length === 0) return undefined
  const start = takeOver({ lists, seed, stays: (field) => !moved.includes(field), stored, values: opened })
  return {
    change: Object.fromEntries(shown.map((field) => [field, next.values[field]])) as Partial<Values>,
    taken: {
      counts: { ...counts, ...Object.fromEntries(shown.map((field) => [field, (counts[field] ?? 0) + 1])) },
      opened: start.values,
      seed: next.seed,
    },
  }
}
