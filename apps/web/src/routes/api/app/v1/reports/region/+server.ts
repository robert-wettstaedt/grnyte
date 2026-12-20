import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listRegionReports } from '$lib/entities/moderation/report/triage/queue.server'

export const POST = appEndpoint('reports/region', {
  auth: 'bearer',
  handler: async (input) => ({ reports: await listRegionReports(input) }),
})
