import { query } from '$app/server'
import * as z from '$lib/components/forms/zod'
import { removalTargetSchema } from '$lib/entities/moderation/dto'
import { authedQuery } from '$lib/infra/remote/authed.server'
import { listRegionReports as listRegionReportsBody } from './queue.server'
import { previewReport } from './report.server'

export const reportPreview = authedQuery(removalTargetSchema, (args, ctx) => previewReport(args, ctx))

export const listRegionReports = query(z.object({ regionFk: z.int().check(z.positive()) }), listRegionReportsBody)
