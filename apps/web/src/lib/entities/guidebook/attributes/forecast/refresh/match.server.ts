import type { Tx } from '$lib/infra/db/connection/pinned.server'
import { forecastCells, forecastLinks, forecastRecords } from '$lib/infra/db/schema/schema'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { and, eq, gt, lte } from 'drizzle-orm'
import { fixtureMode, lookup } from '../provider/condicaster.server'
import type { CondicasterCrag } from '../provider/schema'
import { CLAIM_MS, holdOff, spend } from './budget.server'
import { gridCell } from './grid'
import { whileOn, type Place } from './guard.server'
import { pointOf, targetOf, type Target } from './point.server'

const MATCH_MS = 30 * DAY_MS
/** A little over the lookup's own time limit: after it, a claim without an answer has failed. */
const LOOKUP_MS = 5000
const POLL_MS = 250

/** The CondiCaster crag the place reads its forecast from, looked up once per cell of a region and 30 days. */
export async function matchOf(place: Place): Promise<CondicasterCrag | null | undefined> {
  await whileOn(place, (tx) => dropStale(tx, place))
  let found = await whileOn(place, (tx) => knownMatch(tx, place))
  // Another page's lookup of the same cell is on its way, and its answer is this page's too.
  for (let waited = 0; found === 'pending' && waited < LOOKUP_MS; waited += POLL_MS) {
    await new Promise((resolve) => setTimeout(resolve, POLL_MS))
    found = await whileOn(place, (tx) => knownMatch(tx, place))
  }
  if (found == null || found === 'pending') return undefined
  if ('crag' in found) return found.crag

  const answer = await lookup(found.cell.centre)
  return whileOn(place, async (tx) => {
    if (!answer.ok) {
      await holdOff(tx, place.regionFk, answer.retryAt)
      return undefined
    }
    const crag = answer.value
    const now = Date.now()
    const [answered] = await tx
      .update(forecastCells)
      .set({
        checkedAt: new Date(now),
        cragId: crag?.id ?? null,
        cragName: crag?.name ?? null,
        fixture: fixtureMode(),
        recheckAfter: new Date(now + MATCH_MS),
        timezone: crag?.timezone ?? null,
      })
      .where(and(eq(forecastCells.regionFk, place.regionFk), eq(forecastCells.cell, found.cell.key)))
      .returning({ id: forecastCells.id })
    // The claim went with the region's forecast: an area beneath the place moved away, or a switch-off.
    if (answered == null) return undefined
    await link(tx, place.regionFk, found.target, crag)
    return crag
  })
}

/** Whether this refresh is the one to look the cell up: claimed and paid for. */
async function claimCell(tx: Tx, regionFk: number, cell: string) {
  const now = new Date()
  const recheckAfter = new Date(now.getTime() + CLAIM_MS)
  const claimed = await tx
    .insert(forecastCells)
    .values({ cell, fixture: fixtureMode(), recheckAfter, regionFk })
    .onConflictDoUpdate({
      set: { checkedAt: null, recheckAfter },
      setWhere: lte(forecastCells.recheckAfter, now),
      target: [forecastCells.regionFk, forecastCells.cell],
    })
    .returning({ id: forecastCells.id })
  if (claimed.length === 0) return false
  await spend(tx, regionFk)
  return true
}

/** In a transaction of its own, as a region that may send nothing takes the next one back. */
async function dropStale(tx: Tx, place: Place) {
  if (!fixtureMode()) {
    for (const table of [forecastRecords, forecastLinks, forecastCells]) {
      await tx.delete(table).where(and(eq(table.regionFk, place.regionFk), table.fixture))
    }
  }
  // Its page reads a block's own match first, so one from before it lost its location would hide the area's.
  if (place.kind === 'block' && (await targetOf(tx, place)).kind === 'area') {
    await tx.delete(forecastLinks).where(eq(forecastLinks.blockFk, place.id))
  }
}

/** The match as far as the region's rows give it, or the cell to look up, claimed and paid for. 'pending' while
 *  someone else's lookup of the cell is on its way, undefined when that one failed. */
async function knownMatch(tx: Tx, place: Place) {
  const { regionFk } = place
  const target = await targetOf(tx, place)
  const linked = await linkedCrag(tx, regionFk, target)
  if (linked !== undefined) return { crag: linked }

  const point = await pointOf(tx, target)
  if (point == null) {
    await link(tx, regionFk, target, null)
    return { crag: null }
  }

  const cell = gridCell(point)
  if (await claimCell(tx, regionFk, cell.key)) return { cell, target }

  const crag = await storedCrag(tx, regionFk, cell.key)
  if (crag === undefined || crag === 'pending') return crag
  await link(tx, regionFk, target, crag)
  return { crag }
}

/** The crag of the target's match, null for none, undefined without a match the region can still use. */
async function linkedCrag(tx: Tx, regionFk: number, target: Target): Promise<CondicasterCrag | null | undefined> {
  const [linked] = await tx
    .select({ id: forecastLinks.cragId, name: forecastCells.cragName, timezone: forecastCells.timezone })
    .from(forecastLinks)
    .leftJoin(
      forecastCells,
      and(eq(forecastCells.regionFk, forecastLinks.regionFk), eq(forecastCells.cragId, forecastLinks.cragId)),
    )
    .where(
      and(
        eq(forecastLinks.regionFk, regionFk),
        eq(linkColumn(target), target.id),
        gt(forecastLinks.recheckAfter, new Date()),
      ),
    )
    .limit(1)
  if (linked == null) return undefined
  const { id, name, timezone } = linked
  if (id == null) return null
  return name == null ? undefined : { id, name, timezone }
}

/** The cell's crag, null for none; without an answer yet, whether its lookup can still bring one. */
async function storedCrag(
  tx: Tx,
  regionFk: number,
  cell: string,
): Promise<'pending' | CondicasterCrag | null | undefined> {
  const [{ checkedAt, id, name, recheckAfter, timezone }] = await tx
    .select({
      checkedAt: forecastCells.checkedAt,
      id: forecastCells.cragId,
      name: forecastCells.cragName,
      recheckAfter: forecastCells.recheckAfter,
      timezone: forecastCells.timezone,
    })
    .from(forecastCells)
    .where(and(eq(forecastCells.regionFk, regionFk), eq(forecastCells.cell, cell)))
  if (checkedAt == null) {
    const claimedAt = recheckAfter.getTime() - CLAIM_MS
    return Date.now() - claimedAt < LOOKUP_MS ? 'pending' : undefined
  }
  return id == null || name == null ? null : { id, name, timezone }
}

const linkColumn = ({ kind }: Target) => (kind === 'area' ? forecastLinks.areaFk : forecastLinks.blockFk)

async function link(tx: Tx, regionFk: number, target: Target, crag: CondicasterCrag | null) {
  const cragId = crag?.id ?? null
  const fixture = fixtureMode()
  const recheckAfter = new Date(Date.now() + MATCH_MS)
  await tx
    .insert(forecastLinks)
    .values({
      areaFk: target.kind === 'area' ? target.id : null,
      blockFk: target.kind === 'block' ? target.id : null,
      cragId,
      fixture,
      recheckAfter,
      regionFk,
    })
    .onConflictDoUpdate({ set: { cragId, fixture, recheckAfter, regionFk }, target: linkColumn(target) })
}
