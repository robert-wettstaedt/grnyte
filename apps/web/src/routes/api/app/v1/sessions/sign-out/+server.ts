import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { signOutDevice } from '$lib/auth/session/session.server'

export const POST = appEndpoint('sessions/sign-out', {
  auth: 'bearer',
  handler: async (input) => {
    await signOutDevice(input)
    return { ok: true as const }
  },
  profile: 'optional',
})
