import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { previewReport } from '$lib/entities/moderation/report/write/report.server'
import { authedRun } from '$lib/infra/remote/access/authed.server'

export const POST = appEndpoint('reports/preview', {
  auth: 'bearer',
  handler: (input) => authedRun((ctx) => previewReport(input, ctx)),
})
