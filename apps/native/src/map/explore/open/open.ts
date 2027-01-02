import type { OpenEntity } from '@grnyte/shared/map/explore/narrow'
import { idOf, keyKind, type AreaRow, type Place } from '../../markers/places/places'

/** What a narrowed map must keep. Parking is never narrowed. */
export function entityOf(key = ''): OpenEntity {
  const [kind, id] = [keyKind(key), idOf(key)]
  if (kind === 'area') return { id, kind: 'areas' }
  return kind === 'block' ? { id, kind: 'blocks' } : null
}

/** The open place as the map draws it, or as it was last `seen` while its area exists: a filter can leave an area without
 *  a marker, and its outline stays. */
export function openPlace(
  open: string | undefined,
  seen: Place | undefined,
  drawn: undefined | { areas: readonly AreaRow[]; places: Place[] },
): Place | undefined {
  if (open == null || drawn == null) return undefined
  const place = drawn.places.find(({ key }) => key === open)
  if (place != null) return place
  return seen?.key === open && drawn.areas.some(({ nid }) => `area-${nid}` === open) ? seen : undefined
}
