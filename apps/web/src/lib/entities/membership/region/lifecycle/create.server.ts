import { formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import type * as schema from '$lib/infra/db/schema/schema'
import { regionMembers, regions } from '$lib/infra/db/schema/schema'
import { LOCK, lockKey } from '$lib/infra/remote/access/lock.server'
import { error } from '@sveltejs/kit'
import { count, eq } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { MAX_OWNED_REGIONS, type OwnedRegion } from '../model/dto'

type Db = PostgresJsDatabase<typeof schema>

interface Founder {
  authUserId: string
  name: string
  userId: number
}

export async function assertBelowOwnedCap(tx: Db, userId: number, refusal: FormMessage) {
  // Under the owner lock: two tabs submitting at once would otherwise both count below the cap.
  await lockKey(tx, LOCK.regionOwner, userId)
  const [{ owned }] = await tx.select({ owned: count() }).from(regions).where(eq(regions.createdBy, userId))

  if (owned >= MAX_OWNED_REGIONS) {
    error(409, refusal)
  }
}

/**
 * Found a region and put its creator in it as `region_admin`, in the caller's transaction.
 *
 * On a privileged handle for the same reason `acceptInvitation` is: the founder is not a
 * member yet, and `region_members` deliberately has no self-insert policy (see the comment on the
 * table). Creating the region in this transaction is the authorization, and it is
 * checked right here.
 *
 * Atomic on purpose. A region with no members is unreachable garbage: the `regions` select policy
 * is membership-scoped, so nobody, including its creator, could ever see it again.
 */
export async function createRegionIn(tx: Db, { authUserId, name, userId }: Founder): Promise<{ id: number }> {
  await assertBelowOwnedCap(tx, userId, formError('regions_capReached', { count: MAX_OWNED_REGIONS }))

  const [region] = await tx.insert(regions).values({ createdBy: userId, name }).returning({ id: regions.id })

  // No `invitedByFk`: a null inviter is what marks the founder, the way the member list reads it.
  await tx.insert(regionMembers).values({
    authUserFk: authUserId,
    isActive: true,
    regionFk: region.id,
    role: 'region_admin',
    userFk: userId,
  })

  return { id: region.id }
}

/** The regions this account has founded, oldest first. Over the base `db`, so one the founder
 *  later left still counts against them: under RLS it would have vanished from the list and
 *  handed the seat back. */
export function listOwnedRegions(userId: number): Promise<OwnedRegion[]> {
  return pinnedTx((tx) =>
    tx
      .select({ id: regions.id, name: regions.name })
      .from(regions)
      .where(eq(regions.createdBy, userId))
      .orderBy(regions.id),
  )
}
