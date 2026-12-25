import { m } from '../../../../paraglide/messages'
import type { Details } from './details'

/** The line under a place's name: all the routes it holds, whatever the filter leaves of them on its marker. Undefined while
 *  it loads. Parking never has one, which its key says before it has loaded, so its header keeps its height. */
export function facts(place: string, details: Details | null | undefined): string | undefined {
  if (details === null || place.startsWith('parking')) return ''
  return details && m.routes_routesCount({ count: details.routeCount })
}

/** As the web app writes a parking spot's. */
export const coordinates = ({ lat, long }: { lat: number; long: number }) =>
  `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(long).toFixed(5)}°${long >= 0 ? 'E' : 'W'}`
