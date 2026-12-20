import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { createBunnyVideo } from '$lib/entities/file/finalize.server'

export const POST = appEndpoint('uploads/video/start', {
  auth: 'bearer',
  handler: () => createBunnyVideo(),
})
