// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { query } from '$app/server'
import { moderationRegionSchema, removalTargetSchema } from '$lib/entities/moderation/moderation/model/dto'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { listRegionReports as listRegionReportsBody } from '../moderation/report/triage/queue.server'
import { previewReport } from '../moderation/report/write/report.server'

export const reportPreview = authedQuery(removalTargetSchema, previewReport)

export const listRegionReports = query(moderationRegionSchema, listRegionReportsBody)
