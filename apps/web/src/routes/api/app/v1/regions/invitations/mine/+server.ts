import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listMyInvitations } from '$lib/entities/region/regions.server'

export const GET = appEndpoint('regions/invitations/mine', {
  auth: 'bearer',
  handler: async () => ({ invitations: await listMyInvitations() }),
})
