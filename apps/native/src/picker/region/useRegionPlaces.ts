import { comparing } from '../../map/rows'
import { useRead } from '../../sync/read/useRead'
import { useSynced } from '../../sync/read/useSynced'
import { REGION_PLACES_SQL, regionPlaces, type RegionPlaceRow } from './places'

/** Every area and block of a region on this device, live. Until `settled`, no places can mean that they have not arrived. */
export function useRegionPlaces(regionId: number) {
  const synced = useSynced('map')
  const { answered, data, failed, retry } = useRead<RegionPlaceRow>(REGION_PLACES_SQL, [regionId], synced, ROWS)
  return { failed, places: regionPlaces(data), retry, settled: answered && synced }
}

// By uuid: an area and a block can have the same number.
const ROWS = comparing<RegionPlaceRow>('id', 'block', 'name', 'nid', 'order', 'parent', 'type')
