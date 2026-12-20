import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { deleteRegionCommand } from '$lib/entities/region/regions.server'

export const POST = appEndpoint('regions/delete', {
  auth: 'bearer',
  handler: async (input) => {
    await deleteRegionCommand(input)
    return { ok: true as const }
  },
})
