import { comparing } from '../../map/rows'
import type { RegionPlace } from '../../picker/region/places'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { REGION_ROUTES_SQL, regionRoutes, type RegionRouteRow } from './routes'

/** Every route of a region on this device, live, with where it lies among its `places`. */
export function useRegionRoutes(regionId: number, places: readonly RegionPlace[]) {
  const synced = useSynced('guidebook')
  const { answered, data, failed, retry } = useRead<RegionRouteRow>(REGION_ROUTES_SQL, [regionId], synced, ROWS)
  return { failed, retry, routes: regionRoutes(data, places), settled: answered && synced }
}

const ROWS = comparing<RegionRouteRow>('id', 'block', 'name', 'nid')
