import { updateAreaSchema } from '#entities/guidebook/area/schema'
import * as z from '#forms/zod'
import { editedWords, writeEdit, type QueueEntry } from '#queue/queue'
import { editEntry } from '#queue/subject'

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
