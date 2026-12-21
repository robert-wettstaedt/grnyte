import { getRequestEvent } from '$app/server'
import { PUBLIC_ORIGIN } from '$env/static/public'
import { reauthCaller } from '$lib/auth/reauth/reauth.server'
import { requireLiveSession } from '$lib/auth/session/session.server'
import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { regionInvitations } from '$lib/infra/db/schema/schema'
import {
  refuseCommand,
  requireAuthed,
  requireVerifiedEmail,
  type Context,
} from '$lib/infra/remote/access/authed.server'
import { error } from '@sveltejs/kit'
import { and, eq } from 'drizzle-orm'
import { acceptInvitation, listInvitationsForEmail, livePredicate } from '../admin/members/invite.server'
import { transferRegionOwnership } from '../admin/ownership/ownership.server'
import { deleteRegion, previewRegionDeletion } from '../lifecycle/delete.server'
import type {
  deleteRegionSchema,
  handOverSchema,
  invitationTokenSchema,
  regionFkSchema,
  RegionInvitationItem,
  UserInvitationItem,
} from '../model/dto'
import { assertCanEdit, assertIsMember } from '../settings/edit.server'
import { tagUsage } from '../settings/tags.server'

// The bodies of `regions.remote.ts`, shared with `/api/app/v1/regions/*`.

/** Accept an invitation. The address comes from the verified token, not `ctx.user`, which is the
 *  `public.users` row and carries none. */
export async function acceptRegionInvitation({
  token,
}: {
  token: string
}): Promise<{ regionFk: number; regionName: string }> {
  const { claims } = requireAuthed()
  await requireLiveSession()

  if (claims.email == null) {
    error(401, formError('auth_notSignedIn'))
  }

  return acceptInvitation({ authUserId: claims.sub, email: claims.email, token })
}

/** Live invitations addressed to the signed-in user. A plain `query`: it reads over the base `db`,
 *  and a signed-out caller gets an empty list rather than a 401. */
export async function listMyInvitations(): Promise<UserInvitationItem[]> {
  const email = getRequestEvent().locals.claims?.email
  return email == null ? [] : listInvitationsForEmail(email)
}

/** Pending invitations for a region. A server query, not Zero: Zero syncs whole rows and
 *  `region_invitations` carries the `token` that joins a region. */
export async function listRegionInvitations(
  { regionFk }: z.output<typeof regionFkSchema>,
  ctx: Context,
): Promise<RegionInvitationItem[]> {
  // MEMBERSHIP, not admin: a pending invitation holds a seat, so every member runs this for the
  // seat counter. Admin here 403s on every ordinary member's page load.
  assertIsMember(ctx, regionFk)

  const rows = await ctx.db.query.regionInvitations.findMany({
    columns: { email: true, id: true, lastDeliveredAt: true, lastSentAt: true },
    // The same predicate the accept path uses, so a timed-out invitation stops holding a seat.
    where: and(eq(regionInvitations.regionFk, regionFk), livePredicate()),
    with: { invitedBy: { columns: { username: true } } },
  })

  return rows.map((row) => ({
    email: row.email,
    id: row.id,
    invitedBy: row.invitedBy?.username,
    lastDeliveredAt: row.lastDeliveredAt ?? undefined,
    lastSentAt: row.lastSentAt ?? undefined,
  }))
}

/** How many routes carry each of a region's tags: one grouped read, not one per tag. Until it
 *  lands the remove control stays disabled rather than destroying an unknown quantity. */
export function regionTagUsage(
  { regionFk }: z.output<typeof regionFkSchema>,
  ctx: Context,
): Promise<Record<string, number>> {
  // Admin, not member: RLS only ever scoped this to members, so any region_user could pull tag
  // counts for a region they cannot administer. Not via `lockEditableTags`: no lock wanted here.
  assertCanEdit(ctx, regionFk)

  return tagUsage(ctx.db, regionFk)
}

export async function transferRegionOwnershipCommand({ password, ...target }: z.output<typeof handOverSchema>) {
  // Only a tab from before re-authentication sends a password.
  if (password !== undefined) refuseCommand(formError('auth_reloadPage'))
  const { email, user } = requireVerifiedEmail()
  const result = await transferRegionOwnership({ email, id: user.id }, target, await reauthCaller())
  if (result.kind === 'reauthRequired') refuseCommand(formError('auth_reauthRequired'), 'code')
}

export const regionDeletionPreview = ({ regionFk }: z.output<typeof regionFkSchema>) =>
  previewRegionDeletion(regionFk, requireAuthed().user.id)

/** The owner deletes the region, behind a re-auth grant; the mail links to the server's own origin. */
export async function deleteRegionCommand({ name, password, regionFk }: z.output<typeof deleteRegionSchema>) {
  if (password !== undefined) refuseCommand(formError('auth_reloadPage'))
  const { user } = requireAuthed()
  const result = await deleteRegion(
    { id: user.id },
    { name, regionFk },
    await reauthCaller(),
    new URL(PUBLIC_ORIGIN).origin,
  )
  if (result.kind === 'wrongName') refuseCommand(formError('regions_deleteWrongName'), 'name')
  if (result.kind === 'reauthRequired') refuseCommand(formError('auth_reauthRequired'), 'code')
}

/** `acceptRegionInvitation` as the remote command answers it. */
export const acceptRegionInvitationCommand = async (input: z.output<typeof invitationTokenSchema>) => ({
  data: await acceptRegionInvitation(input),
})
