import * as z from '$lib/forms/zod'
import { subjectKey, writeEdit, type QueueEntry } from '$lib/powersync/queue'
import { describeRow, onDevice } from '$lib/powersync/subject'
import { updateAreaSchema } from './dto'

type Args = z.input<typeof updateAreaSchema>

/** Editing an area joins the device queue: the fields it changed show at once, the area marked until uploaded. */
export const areaQueue: QueueEntry<Args> = {
  apply: async (tx, args) => {
    const { description, id, name, was = {} } = z.parse(updateAreaSchema, args)
    await writeEdit(tx, 'areas', id!, { description: ['description', description || null], name: ['name', name] }, was)
  },
  describe: (args, db) => describeRow(db, 'areas', args.id, 'edit'),
  reopen: async (args, db) => ((await onDevice(db, 'areas', args.id)) ? `/areas/${args.id}/edit` : undefined),
  subject: (args) => subjectKey('areas', args.id),
}
