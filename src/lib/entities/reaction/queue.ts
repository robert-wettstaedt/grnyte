import * as z from '$lib/forms/zod'
import { deviceNid, type QueueEntry } from '$lib/powersync/queue'
import { describeRow } from '$lib/powersync/subject'
import type { AbstractPowerSyncDatabase, Transaction } from '@powersync/web'
import {
  commentIdSchema,
  deleteCommentSchema,
  optimisticReactionId,
  postCommentSchema,
  toggleReactionSchema,
} from './dto'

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

type PostArgs = z.input<typeof postCommentSchema>
/** A comment's device id, when the args name it by one rather than by its serial. */
const deviceId = (id: number | string | undefined) => (typeof id === 'string' ? id : undefined)
const whereComment = (id: number | string) => (typeof id === 'string' ? 'id = ?' : 'nid = ?')

async function insertComment(tx: Transaction, args: PostArgs, account: string) {
  const value = z.parse(postCommentSchema, args)
  const user = await tx.get<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
  const event = await tx.getOptional<{ region_fk: number }>('select region_fk from events where nid = ?', [
    value.eventId,
  ])
  const parent =
    value.parentId == null
      ? undefined
      : await tx.getOptional<{ nid: number; parent_fk: null | number }>(
          `select nid, parent_fk from reactions where ${whereComment(value.parentId)}`,
          [value.parentId],
        )
  // A reply to a reply files under what that reply answers, as `postCommentRow` does.
  const parentFk =
    parent == null ? (typeof value.parentId === 'number' ? value.parentId : null) : (parent.parent_fk ?? parent.nid)
  const uuid = value.uuid!
  await tx.execute('delete from reactions where id = ? and pending = 1', [uuid])
  await tx.execute(
    `insert into reactions (id, uuid, nid, pending, auth_user_fk, body, created_at, event_fk, parent_fk, region_fk,
       type, user_fk)
     values (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, 'comment', ?)`,
    [
      uuid,
      uuid,
      // Never a serial, so nothing can mistake it for one.
      deviceNid(),
      account,
      value.body,
      new Date().toISOString(),
      value.eventId,
      parentFk,
      event?.region_fk ?? null,
      user.nid,
    ],
  )
}

/** The event page, while its event is on the device. */
const eventPage = async (eventId: number, db: AbstractPowerSyncDatabase) =>
  (await db.getOptional('select 1 from events where nid = ?', [eventId])) == null ? undefined : `/events/${eventId}`

/** Posting a comment joins the device queue under its device id: shown at once and marked, until the server's copy. */
export const postCommentQueue: QueueEntry<PostArgs> = {
  apply: insertComment,
  creates: (args) => args.uuid,
  describe: async (args, db) => {
    const event = await db.getOptional<{ area_fk: null | number; block_fk: null | number; route_fk: null | number }>(
      'select area_fk, block_fk, route_fk from events where nid = ?',
      [args.eventId],
    )
    if (event?.route_fk != null) return describeRow(db, 'routes', event.route_fk, 'comment')
    if (event?.block_fk != null) return describeRow(db, 'blocks', event.block_fk, 'comment')
    return event?.area_fk == null ? undefined : describeRow(db, 'areas', event.area_fk, 'comment')
  },
  refersTo: (args) => (typeof args.parentId === 'string' ? [args.parentId] : undefined),
  reopen: (args, db) => eventPage(args.eventId, db),
  text: (args) => args.body,
}

/** Deleting your own comment joins the queue; the placeholder rule then hides it or keeps it for its replies. */
export const deleteCommentQueue: QueueEntry<z.input<typeof deleteCommentSchema>> = {
  apply: async (tx, { commentId }) => {
    await tx.execute(`update reactions set deleted_at = ?, removed_by = 'author' where ${whereComment(commentId)}`, [
      new Date().toISOString(),
      commentId,
    ])
  },
  removes: (args) => deviceId(args.commentId),
  reopen: async () => undefined,
}

/** The Undo of a delete. Marked until the server's copy arrives, which brings back words already erased here. */
export const restoreCommentQueue: QueueEntry<z.input<typeof commentIdSchema>> = {
  apply: async (tx, { commentId }, account) => {
    // Dropped before it uploaded, and gone with the next checkpoint if not yet: it comes back as it was posted.
    const dropped = await tx.getOptional<{ args: string }>(
      `select args from queued_rows where id = ? and state = 'dropped'`,
      [commentId],
    )
    if (dropped != null) return insertComment(tx, JSON.parse(dropped.args) as PostArgs, account)
    const user = await tx.get<{ nid: number }>('select nid from users where auth_user_fk = ?', [account])
    await tx.execute(
      `update reactions set deleted_at = null, removed_by = null, pending = 1, user_fk = ?, auth_user_fk = ?
       where ${whereComment(commentId)}`,
      [user.nid, account, commentId],
    )
  },
  reopen: async () => undefined,
  restores: (args) => deviceId(args.commentId),
}
