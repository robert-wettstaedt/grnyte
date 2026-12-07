import * as z from '$lib/forms/zod'
import { deviceNid, subjectKey, writeEdit, type QueueEntry } from '$lib/powersync/queue'
import { describeRow, onDevice } from '$lib/powersync/subject'
import type { Transaction } from '@powersync/web'
import { climberKey as key, updateRouteSchema } from './dto'

type Args = z.input<typeof updateRouteSchema>

/** Editing a route joins the device queue: its changes show at once, the route marked until uploaded. */
export const routeQueue: QueueEntry<Args> = {
  apply: async (tx, args, account) => {
    const { id, was = {}, ...value } = z.parse(updateRouteSchema, args)
    const routeId = id!
    await writeEdit(
      tx,
      'routes',
      routeId,
      {
        description: ['description', value.description || null],
        firstAscentYear: ['first_ascent_year', value.firstAscentYear ?? null],
        gradeFk: ['grade_fk', value.gradeFk ?? null],
        name: ['name', value.name],
        rating: ['rating', value.rating ?? null],
      },
      was,
    )
    const { region_fk: regionFk } = await tx.get<{ region_fk: number }>('select region_fk from routes where nid = ?', [
      routeId,
    ])
    await applyTags(tx, routeId, regionFk, value.tags ?? [], was.tags)
    await applyClimbers(tx, routeId, regionFk, value.firstAscensionists, was.firstAscensionists, account)
  },
  describe: (args, db) => describeRow(db, 'routes', args.id, 'edit'),
  reopen: async (args, db) => ((await onDevice(db, 'routes', args.id)) ? `/routes/${args.id}/edit` : undefined),
  subject: (args) => subjectKey('routes', args.id),
}

/** As {@link applyTags}, climbers matched by name with case ignored, as the server's `resolveFirstAscensionists`. */
// fallow-ignore-next-line complexity -- mirrors the server's climber resolution, covered by queue.server.test
async function applyClimbers(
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
  const from = base.map(key)
  const nextKeys = next.map(key)
  for (const row of linked.filter((row) => from.includes(key(row)) && !nextKeys.includes(key(row)))) {
    await tx.execute('delete from routes_to_first_ascensionists where id = ?', [row.id])
  }
  const caller = await tx.getOptional<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
  for (const climber of next.filter((climber) => !from.includes(key(climber)))) {
    const claimed = caller != null && climber.userFk === caller.nid ? caller.nid : null
    const found = await tx.getOptional<{ nid: number }>(
      `select nid from first_ascensionists where region_fk = ? and (user_fk = ? or lower(name) = ?) order by user_fk is null`,
      [regionFk, claimed, key(climber)],
    )
    const faNid = found?.nid ?? deviceNid()
    if (found == null) {
      await tx.execute('insert into first_ascensionists (id, nid, name, region_fk, user_fk) values (?, ?, ?, ?, ?)', [
        crypto.randomUUID(),
        faNid,
        climber.name,
        regionFk,
        claimed,
      ])
    }
    if (linked.some((row) => row.nid === faNid)) continue
    await tx.execute(
      'insert into routes_to_first_ascensionists (id, nid, route_fk, first_ascensionist_fk, region_fk) values (?, ?, ?, ?, ?)',
      [crypto.randomUUID(), deviceNid(), routeId, faNid, regionFk],
    )
  }
}

/** The edit's own adds and removes against `base`, the list the form loaded; `undefined` leaves the list untouched. */
async function applyTags(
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
  const from = base
  for (const tag of from.filter((tag) => !next.includes(tag))) {
    await tx.execute('delete from routes_to_tags where route_fk = ? and tag_fk = ?', [routeId, tag])
  }
  for (const tag of next.filter((tag) => !from.includes(tag) && !stored.includes(tag))) {
    await tx.execute('insert into routes_to_tags (id, route_fk, tag_fk, region_fk) values (?, ?, ?, ?)', [
      crypto.randomUUID(),
      routeId,
      tag,
      regionFk,
    ])
  }
}
