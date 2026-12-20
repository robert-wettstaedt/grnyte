import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { logClientError } from '$lib/infra/logging/errors.server'

// Errors happen signed out too; a sent Bearer still credits the row.
export const POST = appEndpoint('client-errors', {
  auth: 'none',
  handler: async (input) => {
    await logClientError(input)
    return { ok: true as const }
  },
})
