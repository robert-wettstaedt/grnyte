import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { replyToFeedback } from '$lib/entities/moderation/feedback/model/inbox.server'

export const POST = appEndpoint('admin/feedback/reply', {
  auth: 'bearer',
  handler: (input) => replyToFeedback(input),
})
