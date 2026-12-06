import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { transferRegionOwnershipCommand } from '$lib/entities/region/regions.server'

export const POST = appEndpoint('regions/transfer', {
  auth: 'bearer',
  handler: async (input) => {
    await transferRegionOwnershipCommand(input)
    return { ok: true as const }
  },
})
