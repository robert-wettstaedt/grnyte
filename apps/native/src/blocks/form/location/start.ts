import { fromMercator } from '@grnyte/shared/geo/mercator'
import { contentExtent, type LatLng, type MapFocus } from '@grnyte/shared/map/camera'
import type { Spot } from '../../../forms/edit/edited'
import type { AreaRow, Located, Place } from '../../../map/markers/places/places'

interface Around {
  /** The block's own area. */
  areaId: number
  areas: readonly AreaRow[]
  located: readonly Located[]
  /** The location in the form. */
  pin: null | Spot
  places: readonly Place[]
}

const GLOBE: MapFocus = { center: [30, 0], zoom: 1 }

/** Where the map starts: on the block's spot, or on what lies around the block. */
export function startOf({ areaId, areas, located, pin, places }: Around): MapFocus {
  if (pin != null) return { center: [pin.lat, pin.long], zoom: 17 }
  const parents = new Map(areas.map(({ nid, parent_fk }) => [nid, parent_fk]))
  for (let id: null | number | undefined = areaId; id != null; id = parents.get(id)) {
    const inside = located.filter((block) => block.areas.some((area) => area.id === id))
    if (inside.length > 0) return framing(inside.map(({ block }) => block))
  }
  const rest = located.length > 0 ? located.map(({ block }) => block) : places.filter(({ kind }) => kind === 'parking')
  return framing(rest)
}

function framing(spots: readonly Pick<Place, 'at'>[]): MapFocus {
  const extent = contentExtent(spots.map(({ at: [long, lat] }): LatLng => [lat, long]))
  if (extent == null) return GLOBE
  const [west, south] = fromMercator([extent[0], extent[1]])
  const [east, north] = fromMercator([extent[2], extent[3]])
  return { extent: [south, west, north, east] }
}
