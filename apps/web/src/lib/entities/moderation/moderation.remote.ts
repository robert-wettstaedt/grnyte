import { getRequestEvent, query } from '$app/server'
import * as z from '$lib/components/forms/zod'
import { authedQuery } from '$lib/infra/remote/authed.server'
import { listDecisions as listDecisionsBody, listRegionDecisions as listRegionDecisionsBody } from './admin.server'
import { removalTargetSchema } from './dto'
import { previewRemoval } from './preview.server'
import { readStatement } from './statement.server'

export const removalPreview = authedQuery(removalTargetSchema, (args, ctx) => previewRemoval(args, ctx))

export const removalStatement = query(z.int().check(z.positive()), (decisionId) => {
  const { locals } = getRequestEvent()
  return readStatement(decisionId, locals)
})

export const listDecisions = query(listDecisionsBody)

export const listRegionDecisions = query(z.object({ regionFk: z.int().check(z.positive()) }), listRegionDecisionsBody)
