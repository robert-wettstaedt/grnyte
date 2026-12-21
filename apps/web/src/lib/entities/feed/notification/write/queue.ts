import * as z from '$lib/components/forms/validation/zod'
import type { QueueEntry } from '$lib/sync/powersync/queue/queue'
import { markFeedSeenSchema, markReadSchema } from '@grnyte/shared/entities/feed/notification/schema'
import { ms } from '@grnyte/shared/powersync/rows'

/** Opening the inbox joins the device queue: the badge clears at once, and `upTo` keeps a resend to what was shown. */
export const markReadQueue: QueueEntry<z.input<typeof markReadSchema>> = {
  apply: async (tx, args) => {
    const { upTo } = z.parse(markReadSchema, args)
    if (upTo == null) return
    const unread = await tx.getAll<{ created_at: string; id: string }>(
      'select id, created_at from notifications where read_at is null',
    )
    const shown = unread.filter((row) => (ms(row.created_at) ?? Infinity) <= upTo)
    await tx.execute('update notifications set read_at = ? where id in (select value from json_each(?))', [
      new Date().toISOString(),
      JSON.stringify(shown.map((row) => row.id)),
    ])
  },
  reopen: async () => undefined,
}

export const markFeedSeenQueue: QueueEntry<z.input<typeof markFeedSeenSchema>> = {
  apply: async (tx, args) => {
    const { seenAt } = z.parse(markFeedSeenSchema, args)
    const settings = await tx.getOptional<{ id: string; seen_up_to_event_at: null | string }>(
      'select id, seen_up_to_event_at from user_settings',
    )
    if (settings != null && (ms(settings.seen_up_to_event_at) ?? 0) < seenAt) {
      await tx.execute('update user_settings set seen_up_to_event_at = ? where id = ?', [
        new Date(seenAt).toISOString(),
        settings.id,
      ])
    }
  },
  reopen: async () => undefined,
}
