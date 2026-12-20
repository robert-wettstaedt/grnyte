import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { mailForwardingQuery } from '$lib/auth/methods/identities.server'

export const GET = appEndpoint('mail-forwarding', {
  auth: 'bearer',
  handler: () => mailForwardingQuery(),
  profile: 'optional',
})
