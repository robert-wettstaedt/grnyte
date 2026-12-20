import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { confirmAppleReauth } from '$lib/auth/app/identity/appleReauth.server'

export const POST = appEndpoint('reauth/apple/confirm', {
  auth: 'bearer',
  handler: confirmAppleReauth,
  profile: 'optional',
})
