import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { userContributionCount } from '$lib/entities/event/event.server'
import { authedRun } from '$lib/infra/remote/authed.server'

export const POST = appEndpoint('users/contribution-count', {
  auth: 'bearer',
  handler: async ({ userId }) => ({ count: await authedRun((ctx) => userContributionCount(userId, ctx)) }),
})
