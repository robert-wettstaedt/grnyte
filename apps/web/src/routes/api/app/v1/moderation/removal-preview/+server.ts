import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { previewRemoval } from '$lib/entities/moderation/moderation/model/preview.server'
import { authedRun } from '$lib/infra/remote/access/authed.server'

export const POST = appEndpoint('moderation/removal-preview', {
  auth: 'bearer',
  handler: (input) => authedRun((ctx) => previewRemoval(input, ctx)),
})
