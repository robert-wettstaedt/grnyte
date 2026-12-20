import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { createBunnyVideo } from '$lib/entities/guidebook/file/upload/finalize.server'

export const POST = appEndpoint('uploads/video/start', {
  auth: 'bearer',
  handler: () => createBunnyVideo(),
})
