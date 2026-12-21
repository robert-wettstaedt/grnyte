import { applyRls } from '$lib/infra/db/connection/db.server'
import { asCaller, asPrivileged, defineServerMutator } from '$lib/sync/write/serverMutator.server'
import { markFeedSeenSchema, markReadSchema } from '@grnyte/shared/entities/feed/notification/schema'
import {
  markEventFeedSeenRow,
  markNotificationsReadRow,
  subscribeToPushRow,
  unsubscribeFromPushRow,
} from '../inbox/inbox.server'
import { endpointSchema, subscriptionSchema } from '../model/dto'

export const notificationsServerMutatorDefs = {
  notifications: {
    markFeedSeen: defineServerMutator(markFeedSeenSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => markEventFeedSeenRow(args, { db, user: ctx.user }))
    }),
    markRead: defineServerMutator(markReadSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => markNotificationsReadRow(args, { db, user: ctx.user }))
    }),
    subscribePush: defineServerMutator(subscriptionSchema, async ({ args, ctx, tx }) => {
      await asPrivileged(tx, (db) =>
        subscribeToPushRow(args, { db, dropToCaller: () => applyRls(db, ctx.claims), user: ctx.user }),
      )
    }),
    unsubscribePush: defineServerMutator(endpointSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => unsubscribeFromPushRow(args, { db, user: ctx.user }))
    }),
  },
}
