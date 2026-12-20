import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { acceptRegionInvitation } from '$lib/entities/membership/region/write/regions.server'

export const POST = appEndpoint('regions/invitations/accept', {
  auth: 'bearer',
  handler: acceptRegionInvitation,
})
