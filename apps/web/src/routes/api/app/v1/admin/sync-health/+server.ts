import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { syncHealth } from '$lib/infra/logging/syncHealth.server'

export const GET = appEndpoint('admin/sync-health', {
  auth: 'bearer',
  handler: () => syncHealth(),
})
