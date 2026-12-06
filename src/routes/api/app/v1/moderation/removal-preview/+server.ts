import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { previewRemoval } from '$lib/entities/moderation/preview.server'
import { authedRun } from '$lib/remote/authed.server'

export const POST = appEndpoint('moderation/removal-preview', {
  auth: 'bearer',
  handler: (input) => authedRun((ctx) => previewRemoval(input, ctx)),
})
