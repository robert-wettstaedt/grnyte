import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { acceptRegionInvitation } from '$lib/entities/region/regions.server'

export const POST = appEndpoint('regions/invitations/accept', {
  auth: 'bearer',
  handler: acceptRegionInvitation,
})
