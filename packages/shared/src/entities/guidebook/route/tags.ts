import type { Transaction } from '@powersync/common'

/** The edit's own adds and removes against `base`, the list the form loaded; `undefined` leaves the list untouched. */
export async function applyTags(
  tx: Transaction,
  routeId: number,
  regionFk: number,
  next: string[],
  base: string[] | undefined,
) {
  if (base === undefined) return
  const stored = (
    await tx.getAll<{ tag_fk: string }>('select tag_fk from routes_to_tags where route_fk = ?', [routeId])
  ).map((row) => row.tag_fk)
  for (const tag of base.filter((tag) => !next.includes(tag))) {
    await tx.execute('delete from routes_to_tags where route_fk = ? and tag_fk = ?', [routeId, tag])
  }
  for (const tag of next.filter((tag) => !base.includes(tag) && !stored.includes(tag))) {
    // PowerSync's SQL `uuid()`: React Native has no `crypto`.
    await tx.execute('insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values (uuid(), ?, ?, ?)', [
      routeId,
      tag,
      regionFk,
    ])
  }
}
