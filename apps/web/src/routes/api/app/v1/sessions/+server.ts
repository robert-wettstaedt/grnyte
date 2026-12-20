import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { signedInDevices } from '$lib/auth/session/session.server'

export const GET = appEndpoint('sessions', {
  auth: 'bearer',
  handler: async () => ({
    devices: (await signedInDevices()).map((device) => ({
      ...device,
      activeAt: new Date(device.activeAt).getTime(),
      signedInAt: new Date(device.signedInAt).getTime(),
    })),
  }),
  profile: 'optional',
})
