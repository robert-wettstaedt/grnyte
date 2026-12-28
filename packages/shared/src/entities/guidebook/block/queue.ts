import { writePin } from '#entities/guidebook/block/pin'
import { updateBlockSchema } from '#entities/guidebook/block/schema'
import * as z from '#forms/zod'
import { editedWords, nidOf, writeEdit, type QueueEntry } from '#queue/queue'
import { editEntry } from '#queue/subject'

type Args = z.input<typeof updateBlockSchema>

/** Editing a block joins the device queue: its changes and pin show at once, the block marked until uploaded. */
export const blockQueue: QueueEntry<Args> = {
  apply: async (tx, args) => {
    const { description, estimated, id, lat, long, name, was } = z.parse(updateBlockSchema, args)
    await writeEdit(tx, 'blocks', id!, { description: ['description', description || null], name: ['name', name] }, was)
    // The pin is one value, written whole when the form changed it.
    if ('pin' in was) {
      await writePin(tx, await nidOf(tx, 'blocks', id!), lat == null || long == null ? null : { estimated, lat, long })
    }
  },
  ...editEntry('blocks'),
  text: editedWords,
}
