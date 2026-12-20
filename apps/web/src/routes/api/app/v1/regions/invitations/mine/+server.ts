import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listMyInvitations } from '$lib/entities/membership/region/write/regions.server'

export const GET = appEndpoint('regions/invitations/mine', {
  auth: 'bearer',
  handler: async () => ({ invitations: await listMyInvitations() }),
})
