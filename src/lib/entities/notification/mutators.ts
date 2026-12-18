import { defineMutator } from '@rocicorp/zero'
import { endpointSchema, markFeedSeenSchema, markReadSchema, subscriptionSchema } from './dto'

const waitForServer = async () => {}

export const notificationsMutatorDefs = {
  notifications: {
    markFeedSeen: defineMutator(markFeedSeenSchema, waitForServer),
    markRead: defineMutator(markReadSchema, waitForServer),
    subscribePush: defineMutator(subscriptionSchema, waitForServer),
    unsubscribePush: defineMutator(endpointSchema, waitForServer),
  },
}
