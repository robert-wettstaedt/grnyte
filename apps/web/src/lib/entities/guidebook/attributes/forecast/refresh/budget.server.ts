import { MAX_OWNED_REGIONS } from '$lib/entities/membership/region/model/dto'
import type { Tx } from '$lib/infra/db/connection/pinned.server'
import { forecastUsage, regions } from '$lib/infra/db/schema/schema'
import { LOCK } from '$lib/infra/remote/access/lock.server'
import { and, eq, sql, TransactionRollbackError } from 'drizzle-orm'

/** Requests to CondiCaster per region and UTC day, lookups included. */
const REGION_BUDGET = 20

export const CLAIM_MS = 60_000

export async function holdOff(tx: Tx, regionFk: number, retryAfter: Date | null): Promise<void> {
  if (retryAfter == null) return
  await tx
    .update(forecastUsage)
    .set({ retryAfter })
    // The latest day, not today: the answer can arrive just after midnight.
    .where(
      and(
        eq(forecastUsage.regionFk, regionFk),
        eq(forecastUsage.day, sql`(select max(day) from ${forecastUsage} where region_fk = ${regionFk})`),
      ),
    )
}

/** Counts one request, or throws the caller's transaction back when the region may send none, its claim included.
 *  The owner's sum counts deleted and handed-over regions, so founding another buys no fresh budget. */
export async function spend(tx: Tx, regionFk: number): Promise<void> {
  const day = usageDay()
  // Regions of one owner send at the same time, and each would read the sum without the others'.
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtext(${LOCK.forecastOwner}), created_by) from ${regions} where id = ${regionFk}`,
  )
  const now = new Date().toISOString()
  // Twice, as only the conflict clause sees a 429 stored while this statement waited for the row.
  const sent = await tx.execute(sql`
    insert into ${forecastUsage} (region_fk, owner_fk, day, requests)
    select region.id, region.created_by, ${day}, 1 from ${regions} region
    where region.id = ${regionFk}
      and not exists (select 1 from ${forecastUsage} where region_fk = region.id
        and retry_after > ${now}::timestamptz)
      and (region.created_by is null or
      (select coalesce(sum(requests), 0) from ${forecastUsage} where owner_fk = region.created_by and day = ${day})
      < ${REGION_BUDGET}::int * greatest(${MAX_OWNED_REGIONS}::int,
        (select count(*) from ${regions} owned where owned.created_by = region.created_by)))
    on conflict (region_fk, day) do update set requests = forecast_usage.requests + 1
    where forecast_usage.requests < ${REGION_BUDGET}
      and (forecast_usage.retry_after is null or forecast_usage.retry_after <= ${now}::timestamptz)
    returning 1`)
  if (sent.length === 0) throw new TransactionRollbackError()
}

/** The UTC day a request counts for. */
export const usageDay = (at = Date.now()) => new Date(at).toISOString().slice(0, 10)
