import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { previewReport } from '$lib/entities/report/report.server'
import { authedRun } from '$lib/infra/remote/authed.server'

export const POST = appEndpoint('reports/preview', {
  auth: 'bearer',
  handler: (input) => authedRun((ctx) => previewReport(input, ctx)),
})
