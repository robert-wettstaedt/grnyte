import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import { useQuery } from '@powersync/react'
import { layersOf, type RegionRow } from './regions'

/** The reader's region layers, live; nothing until the device has answered. The device holds only regions the reader
 *  is an active member of. */
export function useRegionLayers(): MapLayer[] | undefined {
  const { data, isLoading } = useQuery<RegionRow>('select nid, name, settings from regions')
  return isLoading ? undefined : layersOf(data)
}
