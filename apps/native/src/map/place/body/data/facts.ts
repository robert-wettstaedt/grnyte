import { m } from '../../../../paraglide/messages'
import type { Details } from './details'

/** The line under a place's name: all the routes it holds, whatever the filter leaves of them on its marker. */
export function facts({ kind, routeCount, spot }: Details): string {
  if (kind === 'parking') return spot == null ? '' : coordinates(spot)
  return m.routes_routesCount({ count: routeCount })
}

/** As the web app writes a parking spot's. */
const coordinates = ({ lat, long }: { lat: number; long: number }) =>
  `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(long).toFixed(5)}°${long >= 0 ? 'E' : 'W'}`
