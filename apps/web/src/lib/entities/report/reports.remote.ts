import { query } from '$app/server'
import * as z from '$lib/components/forms/validation/zod'
import { removalTargetSchema } from '$lib/entities/moderation/moderation/model/dto'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { listRegionReports as listRegionReportsBody } from '../moderation/report/triage/queue.server'
import { previewReport } from '../moderation/report/write/report.server'

export const reportPreview = authedQuery(removalTargetSchema, (args, ctx) => previewReport(args, ctx))

export const listRegionReports = query(z.object({ regionFk: z.int().check(z.positive()) }), listRegionReportsBody)
