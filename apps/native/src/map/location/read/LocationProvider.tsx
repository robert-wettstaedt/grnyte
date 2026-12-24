import { usePathname } from 'expo-router'
import { createContext, use, type ReactNode } from 'react'
import { mapInView } from '../../place/surface'
import { useLocation, type MapLocation } from './useLocation'

const LocationContext = createContext<MapLocation | null>(null)

/** The one reader of the phone's location, for the map and for what shows over it. */
export function LocationProvider({ children }: { children: ReactNode }) {
  // Only while the map is in view, an open place over it included: the position is read for nothing else.
  const location = useLocation(mapInView(usePathname()))
  return <LocationContext value={location}>{children}</LocationContext>
}

export function useMapLocation(): MapLocation {
  const location = use(LocationContext)
  if (location == null) throw new Error('no location reader')
  return location
}
