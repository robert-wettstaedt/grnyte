import { usePathname } from 'expo-router'
import { createContext, use, type ReactNode } from 'react'
import { locating, mapInView, spotMap } from '../../place/surface'
import { useLocation, type MapLocation } from './useLocation'

const LocationContext = createContext<MapLocation | null>(null)

/** The one reader of the phone's location, for the map and for the pages that say how far away they are. */
export function LocationProvider({ children }: { children: ReactNode }) {
  const path = usePathname()
  // A route's page needs no compass, whose every step would draw the map below it again.
  const location = useLocation(locating(path), mapInView(path) || spotMap(path))
  return <LocationContext value={location}>{children}</LocationContext>
}

export function useMapLocation(): MapLocation {
  const location = use(LocationContext)
  if (location == null) throw new Error('no location reader')
  return location
}
