import { markerKey } from '../map/markers/places/places'
import type { KindName } from '../ui/kind/kind'

/** One level of the path. The region is the first, and has no id. */
export interface Crumb {
  id: null | number
  kind: 'region' | KindName
  label: string
}

/** One choice. `reason` takes it away and says why: no row is weak without one. `openable` leads one level down in
 *  place of picking it; `info` only shows what is there. */
export interface PickerItem {
  /** What it lies in, for a row of a search. */
  crumbs?: string[]
  id: number
  info?: boolean
  kind: KindName
  openable?: boolean
  reason?: string
  title: string
}

/** Areas, blocks and routes count their ids apart, so the id alone names no row and no level. */
export function keyOf({ id, kind }: Pick<Crumb, 'id' | 'kind'>): string {
  if (kind === 'region' || id == null) return 'region'
  return kind === 'route' ? `route-${id}` : markerKey(kind, id)
}
