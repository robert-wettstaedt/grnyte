import * as z from '$lib/forms/zod'
import {
  createdWords,
  deviceNid,
  deviceRefs,
  editedWords,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '$lib/powersync/queue'
import { describeRow, editEntry, onDevice } from '$lib/powersync/subject'
import type { Transaction } from '@powersync/web'
import { createAreaSchema, updateAreaSchema } from './dto'

type Args = z.input<typeof updateAreaSchema>

/** Editing an area joins the device queue: the fields it changed show at once, the area marked until uploaded. */
export const areaQueue: QueueEntry<Args> = {
  apply: async (tx, args) => {
    const { description, id, name, was = {} } = z.parse(updateAreaSchema, args)
    await writeEdit(tx, 'areas', id!, { description: ['description', description || null], name: ['name', name] }, was)
  },
  ...editEntry('areas'),
  text: editedWords,
}

type Create = z.input<typeof createAreaSchema>

/** Adding an area joins the device queue under its device id: it shows at once under its parent, marked. */
export const areaCreateQueue: QueueEntry<Create> = {
  apply: async (tx, args, account) => {
    const value = z.parse(createAreaSchema, args)
    const user = await tx.get<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
    const [where, id] = rowWhere(value.parentFk)
    const parent =
      value.parentFk == null
        ? undefined
        : await tx.getOptional<{ nid: number }>(`select nid from areas where ${where}`, [id])
    // Saving again after a refusal reuses its id; the refused row stays until the next checkpoint.
    await tx.execute('delete from areas where id = ? and pending = 1', [value.uuid!])
    await tx.execute(
      `insert into areas (id, uuid, nid, pending, created_at, created_by, description, name, parent_fk, region_fk)
       values (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`,
      [
        value.uuid!,
        value.uuid!,
        deviceNid(),
        new Date().toISOString(),
        user.nid,
        value.description || null,
        value.name,
        parent?.nid ?? (typeof value.parentFk === 'number' ? value.parentFk : null),
        value.regionFk,
      ],
    )
    if (parent != null) await refreshDeviceAreaType(tx, parent.nid)
  },
  creates: (args) => args.uuid,
  describe: (args, db) => describeRow(db, 'areas', args.uuid, 'create'),
  refersTo: (args) => deviceRefs(args.parentFk),
  reopen: async (args, db) => ((await onDevice(db, 'areas', args.uuid)) ? `/areas/${args.uuid}` : undefined),
  text: createdWords,
}

/** As the server's `refreshAreaType`: blocks make a sector, sub-areas an area, neither no type. */
export async function refreshDeviceAreaType(tx: Transaction, nid: number) {
  await tx.execute(
    `update areas set type = case
       when exists (select 1 from blocks where area_fk = ?1 and deleted_at is null) then 'sector'
       when exists (select 1 from areas where parent_fk = ?1 and deleted_at is null) then 'area'
     end where nid = ?1`,
    [nid],
  )
}
