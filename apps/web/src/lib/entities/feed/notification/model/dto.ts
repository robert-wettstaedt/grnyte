import * as z from '$lib/components/forms/validation/zod'
import type { EventObjectType } from '$lib/entities/feed/event/model/dto'
import type { EventEntity } from '$lib/entities/feed/event/model/entity'
import type { Author } from '$lib/entities/ref/displayName'
import type { Notification } from '$lib/sync/zero/zql-schema.gen'

/**
 * One row of the inbox, ready to render.
 *
 * A notification names its object in the same six typed columns an event does, so the thing it is
 * about arrives nested with the row and no second pass joins anything.
 */
export interface NotificationListItem {
  /** Who caused it, to draw: see `toActor`. */
  actor: Author
  /** Who caused it, null once they deleted their account. Never the recipient. */
  actorFk: null | number
  createdAt: number
  decisionFk: number | undefined
  /**
   * The thing this row is about, ready to draw. Absent when no object is set, which is what a row
   * backfilled from a pair pointing at something already deleted ends up as.
   */
  entity: EventEntity | undefined
  /**
   * The card this row is about, when it is about one.
   *
   * What makes an inbox row openable. A comment, a reply, a mention inside a comment and an emoji
   * all happened under one event, and the event's own page is where that conversation is; without
   * this the row could only offer the route or the area the card happened to name, which is the
   * part the reader already knew.
   */
  eventFk: number | undefined
  id: number
  /** Whatever the sentence needs that the entity cannot answer, e.g. the granted role. */
  metadata: string | undefined
  /** Which object, from whichever typed column is set. Absent when none is. */
  object: undefined | { id: number | string; type: EventObjectType }
  /**
   * The comment the row was written about, so the page it opens can scroll to the line rather
   * than to the card. Absent for an emoji and for a mention in a description.
   */
  reactionFk: number | undefined
  /** Epoch millis of when the reader opened the inbox on this row; `undefined` = unread. */
  readAt: number | undefined
  regionFk: number
  sourceType: NotificationSourceType
}

/** What a notification is about. Derived from `notifications.source_type`. */
export type NotificationSourceType = Notification['sourceType']

/** What `PushManager.subscribe` hands back, narrowed to what a send needs. */
export const subscriptionSchema = z.object({
  auth: z.string().check(z.minLength(1)),
  endpoint: z.string().check(z.minLength(1)),
  expirationTime: z.optional(z.nullable(z.number())),
  p256dh: z.string().check(z.minLength(1)),
})

export const endpointSchema = z.object({ endpoint: z.string().check(z.minLength(1)) })

/**
 * `userId` is for the optimistic write only: the server marks its own caller's rows. `upTo` is the
 * newest shown row's `created_at` in floored epoch ms; absent marks all (tabs from before it, #1224).
 */
export const markReadSchema = z.object({
  upTo: z.optional(z.int().check(z.positive())),
  userId: z.optional(z.int()),
})

export const markFeedSeenSchema = z.object({ seenAt: z.int().check(z.positive()), userId: z.optional(z.int()) })
