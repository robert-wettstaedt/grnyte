import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listDecisions } from '$lib/entities/moderation/moderation/write/admin.server'

export const GET = appEndpoint('admin/decisions', {
  auth: 'bearer',
  handler: async () => ({ decisions: await listDecisions() }),
})
