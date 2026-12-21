import { regionScopedTables, type Tx } from '../move/regionMove'

/** Membership tables are only touched when dropping the region outright. */
const MEMBERSHIP = ['region_members', 'region_invitations']

/** Kept for appeals and for the day's forecast budget: they lose their region only with the region, as the foreign
 *  key's SET NULL would. */
const KEPT = ['forecast_usage', 'moderation_decisions']

export interface PurgeRegionOptions {
  dropRegion: boolean
  regionId: number
}

/** The purge inside `tx`. See `purge-region.ts`. */
export async function purgeRegion(tx: Tx, { dropRegion: DROP_REGION, regionId: REGION_ID }: PurgeRegionOptions) {
  await tx`set local session_replication_role = replica` // drop FK enforcement for this tx

  // Every region-scoped table, discovered from the schema so this can't drift.
  const regionTables = await regionScopedTables(tx)
  const contentTables = regionTables.filter((t) => !MEMBERSHIP.includes(t) && !KEPT.includes(t))
  const targets = [...contentTables, ...(DROP_REGION ? MEMBERSHIP : [])]

  const before: { rows: number; table: string }[] = []
  for (const t of targets) {
    const [{ c }] = await tx<{ c: number }[]>`select count(*)::int c from ${tx(t)} where region_fk = ${REGION_ID}`
    if (c > 0) before.push({ rows: c, table: t })
  }

  // Null the only reference into the region from a kept table.
  await tx`
    update public.users set first_ascentionist_fk = null
    where first_ascentionist_fk in (select id from public.first_ascensionists where region_fk = ${REGION_ID})`

  for (const t of contentTables) await tx`delete from ${tx(t)} where region_fk = ${REGION_ID}`
  if (DROP_REGION) {
    for (const t of MEMBERSHIP) await tx`delete from ${tx(t)} where region_fk = ${REGION_ID}`
    for (const t of KEPT) await tx`update ${tx(t)} set region_fk = null where region_fk = ${REGION_ID}`
    await tx`delete from public.regions where id = ${REGION_ID}`
  }

  console.table(before)
  const total = before.reduce((a, b) => a + b.rows, 0)
  console.log(
    `region ${REGION_ID}: ${total} rows across ${before.length} tables${DROP_REGION ? ' (+ region row)' : ''}`,
  )
}
