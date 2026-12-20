import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listErrorLogs } from '$lib/infra/logging/errors.server'

export const GET = appEndpoint('admin/error-logs', {
  auth: 'bearer',
  handler: async () => ({ groups: await listErrorLogs() }),
})
