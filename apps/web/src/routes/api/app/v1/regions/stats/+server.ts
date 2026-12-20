import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { regionStats } from '$lib/entities/membership/region/admin/stats.server'
import { getLocale } from '$lib/paraglide/runtime'

export const POST = appEndpoint('regions/stats', {
  auth: 'bearer',
  handler: async (input) => {
    const stats = await regionStats(input, getLocale())
    return { ...stats, gradeCounts: Object.fromEntries(stats.gradeCounts) }
  },
})
