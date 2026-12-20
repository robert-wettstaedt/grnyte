// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { command, query } from '$app/server'
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import {
  deleteRegionSchema,
  handOverSchema,
  invitationTokenSchema,
  regionFkSchema,
} from '../membership/region/model/dto'
import * as body from '../membership/region/write/regions.server'

// Writes are mutators (`mutators.server.ts`), except three: `acceptRegionInvitation`, whose page renders
// outside `(app)` with no Zero client, and the owner's hand-over and delete, which spend a re-auth grant.

export const regionTagUsage = authedQuery(regionFkSchema, body.regionTagUsage)

export const listRegionInvitations = authedQuery(regionFkSchema, body.listRegionInvitations)

export const acceptRegionInvitation = command(invitationTokenSchema, body.acceptRegionInvitationCommand)

export const listMyInvitations = query(body.listMyInvitations)

export const transferRegionOwnershipCommand = command(handOverSchema, body.transferRegionOwnershipCommand)

export const regionDeletionPreview = query(regionFkSchema, body.regionDeletionPreview)

export const deleteRegionCommand = command(deleteRegionSchema, body.deleteRegionCommand)
