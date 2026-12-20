import { getRequestEvent } from '$app/server'
import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { readStatement } from '$lib/entities/moderation/moderation/record/statement.server'

export const POST = appEndpoint('moderation/statement', {
  auth: 'bearer',
  handler: ({ decisionId }) => readStatement(decisionId, getRequestEvent().locals),
})
