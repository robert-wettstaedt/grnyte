import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { regionTagUsage } from '$lib/entities/membership/region/write/regions.server'
import { authedRun } from '$lib/infra/remote/access/authed.server'

export const POST = appEndpoint('regions/tag-usage', {
  auth: 'bearer',
  handler: async (input) => ({ usage: await authedRun((ctx) => regionTagUsage(input, ctx)) }),
})
