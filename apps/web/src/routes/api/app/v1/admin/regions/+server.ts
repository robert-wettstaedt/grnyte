import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listAllRegions } from '$lib/entities/membership/region/admin/stats.server'
import { getLocale } from '$lib/paraglide/runtime'

export const GET = appEndpoint('admin/regions', {
  auth: 'bearer',
  handler: async () => ({ regions: await listAllRegions(getLocale()) }),
})
