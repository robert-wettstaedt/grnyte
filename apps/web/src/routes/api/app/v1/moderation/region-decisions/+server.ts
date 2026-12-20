import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listRegionDecisions } from '$lib/entities/moderation/moderation/write/admin.server'

export const POST = appEndpoint('moderation/region-decisions', {
  auth: 'bearer',
  handler: async (input) => ({ decisions: await listRegionDecisions(input) }),
})
