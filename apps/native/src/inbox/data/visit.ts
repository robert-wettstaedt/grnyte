import { ms } from '@grnyte/shared/powersync/rows'

/** One look at the inbox, from coming in front until leaving. */
export interface Visit {
  /** Still marks what shows: until the inbox has settled. */
  open: boolean
  /** Up to when this visit has marked, in epoch ms. */
  sent: number
  /** The rows seen unread, which stay new until the visit ends although its mark reads them. */
  unread: ReadonlySet<number>
}

interface Row {
  created_at: string
  nid: number
  read_at: null | string
}

export const newVisit = (): Visit => ({ open: true, sent: 0, unread: new Set() })

/** Records the unread rows, whatever the read has answered. The same visit when none is new. */
export function seen(visit: Visit, rows: readonly Row[]): Visit {
  const added = rows.filter((row) => row.read_at == null && !visit.unread.has(row.nid))
  return added.length === 0 ? visit : { ...visit, unread: new Set([...visit.unread, ...added.map(({ nid }) => nid)]) }
}

/**
 * What showing these rows marks read: up to the newest one's time, if one is unread and the visit has not marked that
 * far. `rows` are the stored ones, a kind the build leaves out included. `settled`: everything has arrived and was
 * read since, so the visit marks nothing after this, and what arrives later stays unread.
 */
export function shown(
  visit: Visit,
  rows: readonly Row[],
  settled: boolean,
): { upTo: number | undefined; visit: Visit } {
  if (!visit.open) return { upTo: undefined, visit }
  const newest = rows.reduce((max, row) => Math.max(max, Math.floor(ms(row.created_at) ?? 0)), 0)
  const upTo = rows.some((row) => row.read_at == null) && newest > visit.sent ? newest : undefined
  return { upTo, visit: upTo == null && !settled ? visit : { ...visit, open: !settled, sent: upTo ?? visit.sent } }
}

/** What leaving marks: the same once more, for a visit that never settled. */
export const left = (visit: Visit, rows: readonly Row[]): number | undefined => shown(visit, rows, true).upTo
