import { query } from '$app/server'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { decisionIdSchema, moderationRegionSchema, removalTargetSchema } from '../model/dto'
import { previewRemoval } from '../model/preview.server'
import { removalStatementQuery } from '../record/statement.server'
import { listDecisions as listDecisionsBody, listRegionDecisions as listRegionDecisionsBody } from './admin.server'

export const removalPreview = authedQuery(removalTargetSchema, previewRemoval)

export const removalStatement = query(decisionIdSchema, removalStatementQuery)

export const listDecisions = query(listDecisionsBody)

export const listRegionDecisions = query(moderationRegionSchema, listRegionDecisionsBody)
