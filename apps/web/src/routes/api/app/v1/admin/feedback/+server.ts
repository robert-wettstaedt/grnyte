import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listFeedback } from '$lib/entities/moderation/feedback/model/inbox.server'

export const GET = appEndpoint('admin/feedback', {
  auth: 'bearer',
  handler: async () => ({ feedback: await listFeedback() }),
})
