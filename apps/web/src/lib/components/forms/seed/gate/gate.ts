import type { ResolvedPathname } from '$app/types'
import { m } from '$lib/paraglide/messages'
import type { QueryPhase } from '@grnyte/shared/sync/phase'

/** A row a form screen needs before its fields can render. */
export interface FormWait<T extends WaitRow = WaitRow> {
  /** Only frames the form (the block of an edited route): another one, after a move, keeps what was typed. */
  frames?: boolean
  /** Title of the not-found state when the row does not exist. */
  notFound: string
  resource: { readonly data: null | T | undefined; readonly phase: QueryPhase }
  /** Also wait for the related rows. Required: a form whose submit replaces a list it seeded must
   *  never get the weaker wait by omission. */
  whole: boolean
}

/** In order: a row keyed off an earlier one is only judged once that one is here. A tuple type, so
 *  a literal infers as one without `const`, which the Svelte ESLint parser rejects in `generics`. */
export type FormWaits = readonly [FormWait, ...FormWait[]]

/** Each wait's row, non-null and in the same position: what the fields receive once the gate opens. */
export type Waited<W extends FormWaits> = { [K in keyof W]: NonNullable<W[K]['resource']['data']> }

export interface WaitRow {
  readonly id: number | string
  readonly uuid?: string
}

/** What a seed keys on: the device uuid where a row has one, which its upload keeps while it swaps the serial. */
export const seedKeyOf = (row: WaitRow) => row.uuid || row.id

/** A wait for something that is no row, open once `ready`: it is never empty and never "not found". */
export const readyWait = (ready: () => boolean): FormWait => ({
  notFound: '',
  resource: {
    get data() {
      return ready() ? { id: 'ready' } : undefined
    },
    get phase() {
      return ready() ? { empty: false, kind: 'answered' as const } : { kind: 'loading' as const }
    },
  },
  whole: false,
})

/** The state a form screen shows a reader who may not edit, with the way back to what it edits. */
export function noEditPermission(
  primaryAction: { href: ResolvedPathname; label: string },
  description = m.form_noEditPermission(),
) {
  return { description, primaryAction, title: m.form_noPermissionTitle() }
}

/** Every row and the ids keying its seed (framing rows aside), or undefined while any row is missing. */
export function waitedRows<W extends FormWaits>(waits: W): undefined | { key: string; rows: Waited<W> } {
  const rows = waits.map(({ resource }) => resource.data)
  if (rows.some((data) => data == null)) {
    return undefined
  }
  const keyed = rows.filter((_, index) => !waits[index].frames)
  return { key: keyed.map((data) => seedKeyOf(data!)).join(':'), rows: rows as Waited<W> }
}
