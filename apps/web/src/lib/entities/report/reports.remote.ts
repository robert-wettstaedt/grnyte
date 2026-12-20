import { query } from '$app/server'
import { removalTargetSchema } from '$lib/entities/moderation/dto'
import * as z from '$lib/forms/zod'
import { authedQuery } from '$lib/remote/authed.server'
import { listRegionReports as listRegionReportsBody } from './queue.server'
import { previewReport } from './report.server'

export const reportPreview = authedQuery(removalTargetSchema, (args, ctx) => previewReport(args, ctx))

export const listRegionReports = query(z.object({ regionFk: z.int().check(z.positive()) }), listRegionReportsBody)
