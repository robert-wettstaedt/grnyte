import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { regionDeletionPreview } from '$lib/entities/membership/region/write/regions.server'

export const POST = appEndpoint('regions/deletion-preview', {
  auth: 'bearer',
  handler: (input) => regionDeletionPreview(input),
})
