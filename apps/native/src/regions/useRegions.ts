import { useQuery } from '@powersync/react'
import { getLocale } from '../paraglide/runtime'
import { useSignedIn } from '../sync/collections'
import { regionList, REGIONS_SQL, type RegionItem, type RegionRow } from './regions'

/** The regions the signed-in person belongs to, live from the device. */
export function useRegions(): RegionItem[] {
  const { account } = useSignedIn()
  return regionList(useQuery<RegionRow>(REGIONS_SQL, [account]).data, getLocale())
}
