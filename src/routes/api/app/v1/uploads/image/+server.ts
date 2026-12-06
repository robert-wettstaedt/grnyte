import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { finalizeImage } from '$lib/entities/file/finalize.server'

export const POST = appEndpoint('uploads/image', {
  auth: 'bearer',
  handler: async (input) => ({ id: (await finalizeImage(input)).id }),
})
