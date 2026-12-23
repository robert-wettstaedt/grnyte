import { collectAreaSubtreeIds } from '$lib/entities/guidebook/area/model/area.server'
import type { Tx } from '$lib/infra/db/connection/pinned.server'
import { areas, blocks, geolocations } from '$lib/infra/db/schema/schema'
import type { Coords } from '$lib/map/base/map'
import { and, avg, eq, inArray, isNull } from 'drizzle-orm'
import type { Place } from './guard.server'

/** What a page's match hangs on: a block with a location of its own, otherwise the area. */
export type Target = { id: number; kind: 'area' } | { id: number; kind: 'block'; point: Coords }

/** The middle of the located blocks beneath the area, otherwise of its parking. */
export async function pointOf(tx: Tx, target: Target): Promise<Coords | undefined> {
  if (target.kind === 'block') return target.point

  const beneath = await collectAreaSubtreeIds(tx, target.id)
  const [ofBlocks] = await tx
    .select(MIDDLE)
    .from(geolocations)
    .innerJoin(blocks, eq(blocks.geolocationFk, geolocations.id))
    .innerJoin(areas, eq(blocks.areaFk, areas.id))
    // A merged row is always a deleted one. An estimate counts: the grid is far coarser than its error.
    .where(and(inArray(areas.id, beneath), isNull(areas.deletedAt), isNull(blocks.deletedAt)))
  const [ofParking] = await tx.select(MIDDLE).from(geolocations).where(eq(geolocations.areaFk, target.id))
  const { lat, long } = ofBlocks.lat == null ? ofParking : ofBlocks
  return lat == null || long == null ? undefined : { lat, long }
}

export async function targetOf(tx: Tx, { id, kind }: Place): Promise<Target> {
  if (kind === 'area') return { id, kind }
  const [block] = await tx
    .select({ areaFk: blocks.areaFk, lat: geolocations.lat, long: geolocations.long })
    .from(blocks)
    .leftJoin(geolocations, eq(blocks.geolocationFk, geolocations.id))
    .where(eq(blocks.id, id))
  const { areaFk, lat, long } = block
  return lat == null || long == null ? { id: areaFk, kind: 'area' } : { id, kind, point: { lat, long } }
}

const MIDDLE = { lat: avg(geolocations.lat).mapWith(Number), long: avg(geolocations.long).mapWith(Number) }
