import type { RegionMembership } from '$lib/entities/membership/region/model/dto'
import { collections } from '$lib/sync/powersync/live/collections'
import { psResource } from '$lib/sync/powersync/live/resource.svelte'
import type { QueryPhase } from '$lib/sync/resource/resource.svelte'
import type { ForecastLink, ForecastRecord } from '$lib/sync/zero/zql-schema.gen'
import { quietly } from '$lib/ui/connectivity/pill.svelte'
import { now } from '$lib/ui/device/now.svelte'
import { toZeroRow } from '@grnyte/shared/powersync/rows'
import { and, eq, or } from '@tanstack/db'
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
      (q) => q.from({ b: collections().blocks }).where(({ b }) => eq(b.nid, blockId())),
      [blockId],
      ([row]) => row?.area_fk ?? NONE,
    )
    const areaId = () => (kind() === 'area' ? id() : block.data)
    const link = psResource(
      (q) =>
        q
          .from({ l: collections().forecast_links })
          .where(({ l }) => or(eq(l.block_fk, blockId()), eq(l.area_fk, areaId()))),
      [blockId, areaId],
      (rows) => {
        const links = rows.map((row) => toZeroRow<ForecastLink>('forecast_links', row)).filter(usable)
        return links.find(({ blockFk }) => blockFk != null) ?? links.at(0)
      },
    )
    const regionFk = () => link.data?.regionFk ?? NONE
    const cragId = () => link.data?.cragId ?? NONE
    const records = psResource(
      (q) =>
        q
          .from({ f: collections().forecast_records })
          .where(({ f }) => and(eq(f.region_fk, regionFk()), eq(f.crag_id, cragId()))),
      [regionFk, cragId],
      (rows) => rows.map((row) => toZeroRow<ForecastRecord>('forecast_records', row)).filter(usable),
    )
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
