import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { registerDevice } from '$lib/entities/feed/notification/push/device/tokens.server'

export const POST = appEndpoint('push/register', {
  auth: 'bearer',
  handler: async (input) => {
    await registerDevice(input)
    return { ok: true as const }
  },
})
