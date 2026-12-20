import { PUBLIC_ORIGIN } from '$env/static/public'
import { asPrivileged, defineServerMutator } from '$lib/sync/server/serverMutator.server'
import { feedbackSchema } from '../model/dto'
import { submitFeedbackRow } from './submit.server'

export const feedbackServerMutatorDefs = {
  feedback: {
    // The configured origin, never the request's.
    submit: defineServerMutator(feedbackSchema, async ({ args, ctx, tx }) => {
      await asPrivileged(tx, (db) => submitFeedbackRow(args, { ...ctx, db }, PUBLIC_ORIGIN))
    }),
  },
}
