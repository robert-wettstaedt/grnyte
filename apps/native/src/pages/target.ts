import { markerKey } from '../map/markers/places/places'
import type { GAPS } from '../ui/gaps'

/** A place on the map, a page of the web's paths, or one that is not built yet. */
export type Target = { gap: (typeof GAPS)[number] } | { page: string } | { place: string }

/** Where a thing leads that has a place on the map or a page. */
export const thingTarget = ({ id, type }: { id: string; type: string }): Target =>
  type === 'area' || type === 'block' ? { place: markerKey(type, Number(id)) } : { page: `/${type}s/${id}` }
