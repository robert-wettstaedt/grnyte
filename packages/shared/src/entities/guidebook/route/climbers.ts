import type { Transaction } from '@powersync/common'
import { deviceNid } from '#queue/queue'

/** Climbers match by name with case ignored, on the device as in `resolveFirstAscensionists`. */
export const climberKey = (climber: { name: string }) => climber.name.toLowerCase()

/** As `applyTags`, climbers matched by name with case ignored, as the server's `resolveFirstAscensionists`. */
// fallow-ignore-next-line complexity -- mirrors the server's climber resolution, covered by queue.server.test
export async function applyClimbers(
  tx: Transaction,
  routeId: number,
  regionFk: number,
  next: { name: string; userFk?: null | number }[],
  base: undefined | { name: string }[],
  account: string,
) {
  if (base === undefined) return
  const linked = await tx.getAll<{ id: string; name: string; nid: number }>(
    `select link.id, fa.name, fa.nid from routes_to_first_ascensionists link
       join first_ascensionists fa on fa.nid = link.first_ascensionist_fk
      where link.route_fk = ?`,
    [routeId],
  )
  const from = base.map(climberKey)
  const nextKeys = next.map(climberKey)
  const removed = linked.filter((row) => from.includes(climberKey(row)) && !nextKeys.includes(climberKey(row)))
  for (const row of removed) {
    await tx.execute('delete from routes_to_first_ascensionists where id = ?', [row.id])
  }
  const links = new Set(linked.filter((row) => !removed.includes(row)).map((row) => row.nid))
  const caller = await tx.getOptional<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
  // Names are compared here: SQLite's `lower` folds ASCII only, so it misses "Örjan".
  const climbers = await tx.getAll<{ name: string; nid: number; user_fk: null | number }>(
    'select nid, name, user_fk from first_ascensionists where region_fk = ? order by user_fk is null',
    [regionFk],
  )
  for (const climber of next.filter((climber) => !from.includes(climberKey(climber)))) {
    const claimed = caller != null && climber.userFk === caller.nid ? caller.nid : null
    let found =
      (claimed == null ? undefined : climbers.find((row) => row.user_fk === claimed)) ??
      climbers.find((row) => climberKey(row) === climberKey(climber))
    if (found == null) {
      found = { name: climber.name, nid: deviceNid(), user_fk: claimed }
      climbers.push(found)
      await tx.execute(
        'insert into first_ascensionists (id, nid, name, region_fk, user_fk) values (uuid(), ?, ?, ?, ?)',
        [found.nid, found.name, regionFk, claimed],
      )
    }
    if (links.has(found.nid)) continue
    links.add(found.nid)
    await tx.execute(
      'insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk) values (uuid(), ?, ?, ?, ?)',
      [deviceNid(), routeId, found.nid, regionFk],
    )
  }
}
