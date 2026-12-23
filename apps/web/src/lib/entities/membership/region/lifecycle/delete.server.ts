import { spendGrant, type ReauthCaller } from '$lib/auth/reauth/reauth.server'
import {
  deleteFileRows,
  removeFileStorage,
  type FileStorageTarget,
} from '$lib/entities/guidebook/file/cleanup/cleanup.server'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { activities } from '$lib/infra/db/schema/retired'
import * as schema from '$lib/infra/db/schema/schema'
import {
  areas,
  ascents,
  blocks,
  bunnyStreams,
  events,
  favorites,
  files,
  firstAscensionists,
  geolocations,
  notifications,
  regionInvitations,
  regionMembers,
  regions,
  routeExternalResource27crags,
  routeExternalResource8a,
  routeExternalResources,
  routeExternalResourceTheCrag,
  routes,
  routesToFirstAscensionists,
  routesToTags,
  topoRoutes,
  topos,
  users,
  userSettings,
} from '$lib/infra/db/schema/schema'
import { sendEmailOutcome } from '$lib/infra/email/delivery/send.server'
import { regionDeletedEmailContent } from '$lib/infra/email/messages/membership'
import { contactLocale } from '$lib/ui/i18n/message'
import { and, count, eq, inArray, ne } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { authUsers } from 'drizzle-orm/supabase'
import { lockRegionMembers, requireOwner } from '../admin/ownership/guards.server'

type Db = PostgresJsDatabase<typeof schema>

/**
 * Delete a region and every row that belongs to it, leaves first. Returns the storage targets of
 * its files, for {@link removeFileStorage} once the caller's transaction has committed.
 * Every foreign key here is NO ACTION, so the order is the delete; events cascade their
 * reactions, changes and notifications; membership notices have no event and go by region.
 */
export async function deleteRegionRows(tx: Db, regionFk: number): Promise<FileStorageTarget[]> {
  // First, as a forecast refresh holds this row when it reaches for the area's: the other order deadlocks.
  // Not `for update`, which would also stop a member's edit halfway, and deadlock with that.
  await tx.select({ id: regions.id }).from(regions).where(eq(regions.id, regionFk)).for('no key update')
  await tx.delete(events).where(eq(events.regionFk, regionFk))
  await tx.delete(notifications).where(eq(notifications.regionFk, regionFk))
  await tx.delete(favorites).where(eq(favorites.regionFk, regionFk))
  await tx.delete(activities).where(eq(activities.regionFk, regionFk))

  await tx.delete(topoRoutes).where(eq(topoRoutes.regionFk, regionFk))
  await tx.delete(topos).where(eq(topos.regionFk, regionFk))
  await tx.delete(routesToTags).where(eq(routesToTags.regionFk, regionFk))
  await tx.delete(routesToFirstAscensionists).where(eq(routesToFirstAscensionists.regionFk, regionFk))

  // A profile anywhere may point at one of this region's first ascensionists.
  const fas = tx
    .select({ id: firstAscensionists.id })
    .from(firstAscensionists)
    .where(eq(firstAscensionists.regionFk, regionFk))
  await tx.update(users).set({ firstAscensionistFk: null }).where(inArray(users.firstAscensionistFk, fas))
  await tx.delete(firstAscensionists).where(eq(firstAscensionists.regionFk, regionFk))

  const fileRows = await tx.query.files.findMany({
    columns: { bunnyStreamFk: true, id: true, path: true },
    where: eq(files.regionFk, regionFk),
  })
  const targets = await deleteFileRows(tx, fileRows)
  // A stream whose file was already gone is still the region's.
  await tx.delete(bunnyStreams).where(eq(bunnyStreams.regionFk, regionFk))

  await tx.delete(ascents).where(eq(ascents.regionFk, regionFk))

  // Routes and their external resources point at each other.
  await tx.update(routes).set({ externalResourcesFk: null }).where(eq(routes.regionFk, regionFk))
  await tx
    .update(routeExternalResources)
    .set({ externalResource8aFk: null, externalResource27cragsFk: null, externalResourceTheCragFk: null })
    .where(eq(routeExternalResources.regionFk, regionFk))
  await tx.delete(routeExternalResource8a).where(eq(routeExternalResource8a.regionFk, regionFk))
  await tx.delete(routeExternalResource27crags).where(eq(routeExternalResource27crags.regionFk, regionFk))
  await tx.delete(routeExternalResourceTheCrag).where(eq(routeExternalResourceTheCrag.regionFk, regionFk))
  await tx.delete(routeExternalResources).where(eq(routeExternalResources.regionFk, regionFk))
  await tx.delete(routes).where(eq(routes.regionFk, regionFk))

  // Blocks and geolocations point at each other, and areas nest.
  await tx.update(blocks).set({ geolocationFk: null }).where(eq(blocks.regionFk, regionFk))
  await tx.delete(geolocations).where(eq(geolocations.regionFk, regionFk))
  await tx.delete(blocks).where(eq(blocks.regionFk, regionFk))
  await tx.update(areas).set({ parentFk: null }).where(eq(areas.regionFk, regionFk))
  await tx.delete(areas).where(eq(areas.regionFk, regionFk))

  await tx.delete(regionInvitations).where(eq(regionInvitations.regionFk, regionFk))
  await tx.delete(regionMembers).where(eq(regionMembers.regionFk, regionFk))
  await tx.delete(regions).where(eq(regions.id, regionFk))

  return targets
}

/** `auth.users` is named `users` too: without the alias the join fails at runtime with 42P09. */
const authUser = alias(authUsers, 'auth_user')

export type DeleteRegionResult = { kind: 'deleted' } | { kind: 'reauthRequired' } | { kind: 'wrongName' }

type Owner = { id: number }

const RATE_LIMIT_PAUSE_MS = 1000

/** The preview's count and the mail's recipients: they must agree. */
const otherActiveMembers = (regionFk: number, ownerFk: number) =>
  and(eq(regionMembers.regionFk, regionFk), eq(regionMembers.isActive, true), ne(regionMembers.userFk, ownerFk))

// Files and mail go after the commit: neither can roll back.
export async function deleteRegion(
  owner: Owner,
  { name, regionFk }: { name: string; regionFk: number },
  caller: ReauthCaller,
  origin: string,
): Promise<DeleteRegionResult> {
  const region = await pinnedTx((tx) => requireOwner(tx, regionFk, owner.id))
  if (region.name.trim() !== name.trim()) return { kind: 'wrongName' }

  const deleted = await pinnedTx(async (tx) => {
    await lockRegionMembers(tx, regionFk)
    await requireOwner(tx, regionFk, owner.id)
    if (!(await spendGrant(tx, caller, 'region.delete', String(regionFk)))) return null
    // Read before the rows go: afterwards nothing says who was in it.
    const recipients = await tx
      .select({ email: authUser.email, locale: userSettings.contactLocale })
      .from(regionMembers)
      .innerJoin(authUser, eq(authUser.id, regionMembers.authUserFk))
      .leftJoin(userSettings, eq(userSettings.userFk, regionMembers.userFk))
      .where(otherActiveMembers(regionFk, owner.id))
    return { recipients, targets: await deleteRegionRows(tx, regionFk) }
  })
  if (deleted == null) return { kind: 'reauthRequired' }
  const { recipients, targets } = deleted

  await removeFileStorage(targets)
  // One at a time: Resend rate-limits a burst, and a rate-limited send gets one more try.
  for (const { email, locale } of recipients) {
    if (email == null) continue
    const mail = {
      ...regionDeletedEmailContent({ locale: contactLocale(locale), regionName: region.name, url: origin }),
      idempotencyKey: `region-deleted-${regionFk}-${email}`,
      template: 'region-deleted',
      to: email,
    }
    if ((await sendEmailOutcome(mail, { quietRetry: true })) === 'retry') {
      await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_PAUSE_MS))
      await sendEmailOutcome(mail)
    }
  }

  return { kind: 'deleted' }
}

export function previewRegionDeletion(regionFk: number, userFk: number): Promise<{ ascents: number; members: number }> {
  return pinnedTx(async (tx) => {
    await requireOwner(tx, regionFk, userFk)
    const [[{ members }], [{ ascents: logged }]] = await Promise.all([
      tx.select({ members: count() }).from(regionMembers).where(otherActiveMembers(regionFk, userFk)),
      tx
        .select({ ascents: count() })
        .from(ascents)
        .where(and(eq(ascents.regionFk, regionFk), ne(ascents.createdBy, userFk))),
    ])
    return { ascents: logged, members }
  })
}
