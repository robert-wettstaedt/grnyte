import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { mergePreview } from '$lib/entities/merge/preview.server'
import { authedRun } from '$lib/remote/authed.server'

export const POST = appEndpoint('merge/preview', {
  auth: 'bearer',
  handler: (input) => authedRun((ctx) => mergePreview(input, ctx)),
})
