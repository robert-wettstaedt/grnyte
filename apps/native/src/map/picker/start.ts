import { fromMercator } from '@grnyte/shared/geo/mercator'
import { contentExtent, type LatLng, type MapFocus } from '@grnyte/shared/map/camera'
import type { Spot } from '../../forms/edit/edited'
import type { AreaRow, Located, Place } from '../markers/places/places'

interface Around {
  /** The area the spot belongs to. */
  areaId: number
  areas: readonly AreaRow[]
  located: readonly Located[]
  /** The location in the form. */
  pin: null | Spot
  places: readonly Place[]
}

/** The view close to one spot. */
export const closeUp = ({ lat, long }: Pick<Spot, 'lat' | 'long'>): MapFocus => ({ center: [lat, long], zoom: 17 })

/** The blocks with a location in the area `id`. */
export const blocksIn = (located: readonly Located[], id: number) =>
  located.filter(({ areas }) => areas.some((area) => area.id === id)).map(({ block }) => block)

const GLOBE: MapFocus = { center: [30, 0], zoom: 1 }

/** The view that holds every one of `spots`, or the globe without any. */
export function framing(spots: readonly Pick<Place, 'at'>[]): MapFocus {
  const extent = contentExtent(spots.map(({ at: [long, lat] }): LatLng => [lat, long]))
  if (extent == null) return GLOBE
  const [west, south] = fromMercator([extent[0], extent[1]])
  const [east, north] = fromMercator([extent[2], extent[3]])
  return { extent: [south, west, north, east] }
}

/** Where the map starts: on the spot, or on what lies around it in its area. */
export function startOf({ areaId, areas, located, pin, places }: Around): MapFocus {
  if (pin != null) return closeUp(pin)
  const parents = new Map(areas.map(({ nid, parent_fk }) => [nid, parent_fk]))
  for (let id: null | number | undefined = areaId; id != null; id = parents.get(id)) {
    const inside = blocksIn(located, id)
    if (inside.length > 0) return framing(inside)
  }
  const rest = located.length > 0 ? located.map(({ block }) => block) : places.filter(({ kind }) => kind === 'parking')
  return framing(rest)
}
