import { mergeAreasOnDevice } from '#entities/device/deviceMerges'
import { moveAreasOnDevice } from '#entities/device/deviceMoves'
import { createAreaSchema, mergeAreasSchema, moveAreasSchema, updateAreaSchema } from '#entities/guidebook/area/schema'
import * as z from '#forms/zod'
import { deleteEntry, refreshDeviceAreaType, restoreEntry } from '#queue/deviceRemoval'
import { callerUser, deviceNid, editedWords, rowWhere, writeEdit, type QueueEntry } from '#queue/queue'
import { createEntry, editEntry, mergeEntry, moveEntry, onDevice } from '#queue/subject'

type Args = z.input<typeof updateAreaSchema>

/** Editing an area joins the device queue: the fields it changed show at once, the area marked until uploaded. */
export const areaQueue: QueueEntry<Args> = {
  apply: async (tx, args) => {
    const { description, id, name, was } = z.parse(updateAreaSchema, args)
    await writeEdit(tx, 'areas', id!, { description: ['description', description || null], name: ['name', name] }, was)
  },
  ...editEntry('areas'),
  text: editedWords,
}

type Create = z.input<typeof createAreaSchema>

/** Adding an area joins the device queue under its device id: it shows at once under its parent, marked.
 *  The native app calls `areas.create` since the build that brought its add form. */
export const areaCreateQueue: QueueEntry<Create> = {
  apply: async (tx, args, account) => {
    const value = z.parse(createAreaSchema, args)
    const user = await callerUser(tx, account)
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
  ...createEntry('areas', 'parentFk'),
  // Refused, it is saved again from its add form, with what waits on it. Under a parent only while the device has that.
  reopen: async (args, db, field) => {
    if (!args.parentFk || field === 'parentFk') return `/areas/add?regionFk=${args.regionFk}`
    return (await onDevice(db, 'areas', args.parentFk)) ? `/areas/${args.parentFk}/add` : undefined
  },
}

export const areaDeleteQueue = deleteEntry('areas')
export const areaRestoreQueue = restoreEntry('areaId')

/** An area move joins the device queue: the areas show under their new parent at once, marked until uploaded. */
export const areaMoveQueue: QueueEntry<z.input<typeof moveAreasSchema>> = {
  apply: (tx, args) => moveAreasOnDevice(tx, z.parse(moveAreasSchema, args)),
  ...moveEntry('areas', 'areaIds', 'parentId'),
}

/** A merge joins the device queue: the survivor takes the source's rows at once, the source leaves, marked until
 *  uploaded. */
export const areaMergeQueue: QueueEntry<z.input<typeof mergeAreasSchema>> = {
  apply: (tx, args) => mergeAreasOnDevice(tx, z.parse(mergeAreasSchema, args)),
  ...mergeEntry('areas'),
}
