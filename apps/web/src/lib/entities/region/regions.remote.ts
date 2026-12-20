import { command, query } from '$app/server'
import * as z from '$lib/components/forms/validation/zod'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { deleteRegionSchema, handOverSchema, regionFkSchema } from '../membership/region/model/dto'
import * as body from '../membership/region/write/regions.server'

// Writes are mutators (`mutators.server.ts`), except three: `acceptRegionInvitation`, whose page renders
// outside `(app)` with no Zero client, and the owner's hand-over and delete, which spend a re-auth grant.

export const regionTagUsage = authedQuery(regionFkSchema, body.regionTagUsage)

export const listRegionInvitations = authedQuery(regionFkSchema, body.listRegionInvitations)

export const acceptRegionInvitation = command(z.object({ token: z.uuid() }), async (input) => ({
  data: await body.acceptRegionInvitation(input),
}))

export const listMyInvitations = query(body.listMyInvitations)

export const transferRegionOwnershipCommand = command(handOverSchema, body.transferRegionOwnershipCommand)

export const regionDeletionPreview = query(regionFkSchema, body.regionDeletionPreview)

export const deleteRegionCommand = command(deleteRegionSchema, body.deleteRegionCommand)
