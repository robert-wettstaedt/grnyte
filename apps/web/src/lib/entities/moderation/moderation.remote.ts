import { getRequestEvent, query } from '$app/server'
import * as z from '$lib/components/forms/validation/zod'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { removalTargetSchema } from './moderation/model/dto'
import { previewRemoval } from './moderation/model/preview.server'
import { readStatement } from './moderation/record/statement.server'
import {
  listDecisions as listDecisionsBody,
  listRegionDecisions as listRegionDecisionsBody,
} from './moderation/write/admin.server'

export const removalPreview = authedQuery(removalTargetSchema, (args, ctx) => previewRemoval(args, ctx))

export const removalStatement = query(z.int().check(z.positive()), (decisionId) => {
  const { locals } = getRequestEvent()
  return readStatement(decisionId, locals)
})

export const listDecisions = query(listDecisionsBody)

export const listRegionDecisions = query(z.object({ regionFk: z.int().check(z.positive()) }), listRegionDecisionsBody)
