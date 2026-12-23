import type { RegionMembership } from '$lib/entities/membership/region/model/dto'
import { collections } from '$lib/sync/powersync/live/collections'
import { psResource } from '$lib/sync/powersync/live/resource.svelte'
import type { ForecastLink, ForecastRecord } from '$lib/sync/zero/zql-schema.gen'
import { quietly } from '$lib/ui/connectivity/pill.svelte'
import { now } from '$lib/ui/device/now.svelte'
import { toZeroRow } from '@grnyte/shared/powersync/rows'
import type { QueryPhase } from '@grnyte/shared/sync/phase'
import { and, eq, or, queryOnce, type InitialQueryBuilder } from '@tanstack/db'
import type { ForecastHour } from '../provider/schema'
import type { Forecast, ForecastRefresh } from './dto'
import { toForecast, usable } from './mapper'

/** Whether a region shows forecasts; false until its settings are on the device. */
export const forecastOn = (userRegions: readonly RegionMembership[], regionFk: number): boolean =>
  userRegions.some((region) => region.regionFk === regionFk && region.settings.forecast)

/** Whether a region is known to show none. Not the opposite of {@link forecastOn}: before the region's settings are here,
 *  neither holds. */
export const forecastOff = (userRegions: readonly RegionMembership[], regionFk: number): boolean =>
  userRegions.some((region) => region.regionFk === regionFk && region.synced && !region.settings.forecast)

/** No row's id: a step whose key is not known, or not needed, reads as empty. */
const NONE = -1

const blockRow = (q: InitialQueryBuilder, blockId: number) =>
  q.from({ b: collections().blocks }).where(({ b }) => eq(b.nid, blockId))

const linkRows = (q: InitialQueryBuilder, blockId: number, areaId: number) =>
  q.from({ l: collections().forecast_links }).where(({ l }) => or(eq(l.block_fk, blockId), eq(l.area_fk, areaId)))

const recordRows = (q: InitialQueryBuilder, regionFk: number, cragId: number) =>
  q.from({ f: collections().forecast_records }).where(({ f }) => and(eq(f.region_fk, regionFk), eq(f.crag_id, cragId)))

function toLink(rows: Parameters<typeof toZeroRow>[1][]) {
  const links = rows.map((row) => toZeroRow<ForecastLink>('forecast_links', row)).filter(usable)
  return links.find(({ blockFk }) => blockFk != null) ?? links.at(0)
}

const toRecords = (rows: Parameters<typeof toZeroRow>[1][]) =>
  rows.map((row) => toZeroRow<ForecastRecord>('forecast_records', row)).filter(usable)

/** The forecast on the device for a page: by its block's own match, else by its area's. `answered` says that the rows
 *  are the server's latest, so only then is `due` worth a request. */
export function forecastFor(kind: () => ForecastRefresh['kind'], id: () => number) {
  return quietly(() => {
    const idOf = (wanted: ForecastRefresh['kind']) => (kind() === wanted ? id() : NONE)
    const route = psResource(
      (q) => q.from({ r: collections().routes }).where(({ r }) => eq(r.nid, idOf('route'))),
      [kind, id],
      ([row]) => row?.block_fk ?? NONE,
    )
    const blockId = () => (kind() === 'route' ? route.data : idOf('block'))
    const block = psResource(
      (q) => blockRow(q, blockId()),
      [blockId],
      ([row]) => row?.area_fk ?? NONE,
    )
    const areaId = () => (kind() === 'area' ? id() : block.data)
    const link = psResource((q) => linkRows(q, blockId(), areaId()), [blockId, areaId], toLink)
    const regionFk = () => link.data?.regionFk ?? NONE
    const cragId = () => link.data?.cragId ?? NONE
    const records = psResource((q) => recordRows(q, regionFk(), cragId()), [regionFk, cragId], toRecords)
    const reads = [route, block, link, records]
    const data = $derived<Forecast>(toForecast(link.data, records.data, now()))
    return {
      get answered() {
        return reads.every(({ phase }) => phase.kind === 'answered')
      },
      get data() {
        return data
      },
      get phase(): QueryPhase {
        const empty = data.days.length === 0 && data.hours.length === 0
        const phases = reads.map(({ phase }) => phase.kind)
        if (!empty || phases.every((phase) => phase === 'answered')) return { empty, kind: 'answered' }
        if (phases.includes('error')) return { kind: 'error' }
        // Offline, a match without its records is no answer either.
        const offline = phases.some((phase) => phase === 'unavailable' || phase === 'partial')
        return offline ? { excluded: false, kind: 'unavailable' } : { kind: 'loading' }
      },
    }
  })
}

/** The forecast's running hour for a block, read once from what the device holds, synced this session or not. For a
 *  form: it must neither wait for the sync nor change once it is open. */
export async function readCurrentHour(blockId: number): Promise<ForecastHour | undefined> {
  const [block] = await queryOnce((q) => blockRow(q, blockId))
  const link = toLink(await queryOnce((q) => linkRows(q, blockId, block?.area_fk ?? NONE)))
  if (link?.cragId == null) return undefined
  const { cragId, regionFk } = link
  return toForecast(link, toRecords(await queryOnce((q) => recordRows(q, regionFk, cragId))), now()).current
}
