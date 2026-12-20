// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { query } from '$app/server'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { decisionIdSchema, moderationRegionSchema, removalTargetSchema } from './moderation/model/dto'
import { previewRemoval } from './moderation/model/preview.server'
import { removalStatementQuery } from './moderation/record/statement.server'
import {
  listDecisions as listDecisionsBody,
  listRegionDecisions as listRegionDecisionsBody,
} from './moderation/write/admin.server'

export const removalPreview = authedQuery(removalTargetSchema, previewRemoval)

export const removalStatement = query(decisionIdSchema, removalStatementQuery)

export const listDecisions = query(listDecisionsBody)

export const listRegionDecisions = query(moderationRegionSchema, listRegionDecisionsBody)
