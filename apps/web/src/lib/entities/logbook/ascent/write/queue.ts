import * as z from '$lib/components/forms/validation/zod'
import { deleteEntry } from '$lib/entities/device/deviceRemoval'
import { describeRow, editEntry, onDevice } from '$lib/sync/powersync/queue/contract/subject'
import {
  callerUser,
  deviceNid,
  deviceRefs,
  rowWhere,
  writeEdit,
  type QueueEntry,
} from '$lib/sync/powersync/queue/queue'
import { ascentActionSchema, updateAscentSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
import { type AscentFormInput } from '../model/dto'

/** Logging an ascent joins the device queue: the row shows at once, marked, until the server's copy replaces it. */
export const ascentQueue: QueueEntry<AscentFormInput> = {
  apply: async (tx, args, account) => {
    const value = z.parse(ascentActionSchema, args)
    const user = await callerUser(tx, account)
    const [where, id] = rowWhere(value.routeId)
    const route = await tx.get<{ nid: number; region_fk: number }>(`select nid, region_fk from routes where ${where}`, [
      id,
    ])
    // Saving again after a refusal on the form reuses its id; the refused row stays until the next checkpoint.
    await tx.execute('delete from ascents where id = ? and pending = 1', [value.uuid!])
    await tx.execute(
      `insert into ascents (id, uuid, nid, pending, created_at, created_by, date_time, grade_fk, humidity, notes,
         rating, region_fk, route_fk, temperature, type)
       values (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        value.uuid!,
        value.uuid!,
        // Never a serial, so nothing can mistake it for one; nothing links a row that has not uploaded.
        deviceNid(),
        new Date().toISOString(),
        user.nid,
        value.dateTime,
        value.gradeFk ?? null,
        value.humidity ?? null,
        value.notes || null,
        value.rating ?? null,
        route.region_fk,
        route.nid,
        value.temperature ?? null,
        value.type,
      ],
    )
  },
  creates: (args) => args.uuid,
  describe: (args, db) => describeRow(db, 'routes', args.routeId, 'ascent'),
  keepsGroup: true,
  refersTo: (args) => deviceRefs(args.routeId),
  reopen: async (args, db) =>
    (await onDevice(db, 'routes', args.routeId)) ? `/routes/${args.routeId}/ascents/add` : undefined,
  text: (args) => args.notes || undefined,
}

type Edit = z.input<typeof updateAscentSchema>

/** Editing an uploaded ascent joins the device queue: the fields it changed show at once, the row marked (design D10). */
export const ascentEditQueue: QueueEntry<Edit> = {
  apply: async (tx, args) => {
    const { id, was, ...value } = z.parse(updateAscentSchema, args)
    await writeEdit(
      tx,
      'ascents',
      id!,
      {
        dateTime: ['date_time', value.dateTime],
        gradeFk: ['grade_fk', value.gradeFk ?? null],
        humidity: ['humidity', value.humidity ?? null],
        notes: ['notes', value.notes || null],
        rating: ['rating', value.rating ?? null],
        temperature: ['temperature', value.temperature ?? null],
        type: ['type', value.type],
      },
      was,
    )
  },
  ...editEntry('ascents'),
  text: (args) => ('notes' in (args.was ?? {}) && args.notes ? args.notes : undefined),
}

/** Deleting an ascent joins the device queue; one deleted before it uploaded is never sent (with its create). */
export const ascentDeleteQueue = deleteEntry('ascents')
