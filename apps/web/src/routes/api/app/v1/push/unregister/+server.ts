import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { unregisterDevice } from '$lib/entities/feed/notification/push/device/tokens.server'

export const POST = appEndpoint('push/unregister', {
  auth: 'none',
  handler: async (input) => {
    await unregisterDevice(input)
    return { ok: true as const }
  },
})
