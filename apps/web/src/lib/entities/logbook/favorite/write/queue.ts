import * as z from '$lib/components/forms/validation/zod'
import { deviceNid, deviceRefs, rowWhere, type QueueEntry } from '$lib/sync/powersync/queue/queue'
import { FAVORITE_TABLE, favoriteSetArgs } from '@grnyte/shared/entities/logbook/favorite/schema'

const COLUMN = { area: 'area_fk', block: 'block_fk', route: 'route_fk' } as const

/** A favorite tap joins the device queue: the row shows at once, and the tap names its state, so a resend is safe. */
export const favoriteQueue: QueueEntry<z.input<typeof favoriteSetArgs>> = {
  apply: async (tx, args, account) => {
    const value = z.parse(favoriteSetArgs, args)
    const [where, id] = rowWhere(value.entityId)
    const entity = await tx.getOptional<{ id: string; nid: number; region_fk: number }>(
      `select id, nid, region_fk from ${FAVORITE_TABLE[value.entityType]} where ${where}`,
      [id],
    )
    const user = await tx.getOptional<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
    if (entity == null || user == null) return
    // By user and entity: the server's row carries its serial as id, the device's a text one.
    const mine = `${COLUMN[value.entityType]} = ? and user_fk = ?`
    await tx.execute(`delete from favorites where ${mine}`, [entity.nid, user.nid])
    if (!value.saved) return
    // Text, never a serial: built from the entity's device id, so a re-tap meets the same row.
    await tx.execute(
      `insert into favorites (id, nid, auth_user_fk, created_at, region_fk, ${COLUMN[value.entityType]}, user_fk)
       values (?, ?, ?, ?, ?, ?, ?)`,
      [
        `favorite:${value.entityType}:${entity.id}`,
        deviceNid(),
        account,
        new Date().toISOString(),
        entity.region_fk,
        entity.nid,
        user.nid,
      ],
    )
  },
  refersTo: (args) => deviceRefs(args.entityId),
  reopen: async () => undefined,
}
