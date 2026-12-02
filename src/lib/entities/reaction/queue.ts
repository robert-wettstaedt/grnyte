import * as z from '$lib/forms/zod'
import type { QueueEntry } from '$lib/powersync/queue'
import { optimisticReactionId, toggleReactionSchema } from './dto'

/** An emoji tap joins the device queue: the chip shows at once, and the tap names its state, so a resend is safe. */
export const reactionQueue: QueueEntry<z.input<typeof toggleReactionSchema>> = {
  // fallow-ignore-next-line complexity -- CRAP only: queue.server.test.ts drives on, off, a re-tap and an absent event
  apply: async (tx, args, account) => {
    const value = z.parse(toggleReactionSchema, args)
    const event = await tx.getOptional<{ region_fk: number }>('select region_fk from events where nid = ?', [
      value.eventId,
    ])
    const user = await tx.getOptional<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
    // Not on the device (an old event's page): the chip's own overlay shows the tap until the server's row arrives.
    if (value.on == null || event == null || user == null) return
    const target = [value.eventId, user.nid, value.commentId ?? 0]
    const slot = `event_fk = ? and user_fk = ? and type = 'emoji' and deleted_at is null and coalesce(parent_fk, 0) = ?`
    const now = new Date().toISOString()
    if (!value.on) {
      await tx.execute(`update reactions set deleted_at = ? where ${slot} and body = ?`, [now, ...target, value.emoji])
      return
    }
    const held = await tx.getAll<{ body: string }>(`select body from reactions where ${slot}`, target)
    if (held.some((row) => row.body === value.emoji)) return

    await tx.execute(`update reactions set deleted_at = ? where ${slot}`, [now, ...target])
    // A re-tap meets the row it cleared, under the same id.
    const nid = optimisticReactionId(value.eventId, value.commentId)
    await tx.execute('delete from reactions where id = ?', [String(nid)])
    await tx.execute(
      `insert into reactions (id, nid, auth_user_fk, body, created_at, event_fk, feed_recent, parent_fk, region_fk,
         type, user_fk)
       values (?, ?, ?, ?, ?, ?, 1, ?, ?, 'emoji', ?)`,
      [String(nid), nid, account, value.emoji, now, value.eventId, value.commentId ?? null, event.region_fk, user.nid],
    )
  },
  reopen: async () => undefined,
}
