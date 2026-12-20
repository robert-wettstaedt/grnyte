import type * as z from '$lib/components/forms/validation/zod'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { subscriptionSchema } from '../model/dto'

export const markNotificationsRead = (upTo: number, userId: number | undefined) =>
  write(mutators.notifications.markRead({ upTo, userId }))

export const markEventFeedSeen = (seenAt: number, userId: number | undefined) =>
  write(mutators.notifications.markFeedSeen({ seenAt, userId }))

export const subscribeToPush = (subscription: z.input<typeof subscriptionSchema>) =>
  write(mutators.notifications.subscribePush(subscription))

export const unsubscribeFromPush = (endpoint: string) => write(mutators.notifications.unsubscribePush({ endpoint }))
