import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { startAppleReauth } from '$lib/auth/app/identity/appleReauth.server'

export const POST = appEndpoint('reauth/apple/start', {
  auth: 'bearer',
  handler: startAppleReauth,
  profile: 'optional',
})
