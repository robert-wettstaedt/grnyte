import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { listRegionInvitations } from '$lib/entities/membership/region/write/regions.server'
import { authedRun } from '$lib/infra/remote/access/authed.server'

export const POST = appEndpoint('regions/invitations', {
  auth: 'bearer',
  handler: async (input) => ({
    invitations: (await authedRun((ctx) => listRegionInvitations(input, ctx))).map((invitation) => ({
      ...invitation,
      lastDeliveredAt: invitation.lastDeliveredAt?.getTime(),
      lastSentAt: invitation.lastSentAt?.getTime(),
    })),
  }),
})
