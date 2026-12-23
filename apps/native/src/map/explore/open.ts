import type { OpenEntity } from '@grnyte/shared/map/explore/narrow'
import type { AreaRow, Place } from '../markers/places/places'

/** The place whose sheet is open. */
export interface Open {
  /** Counts the times it was asked for from outside the map. Absent after a tap. */
  asked?: number
  key: string
  /** As it was opened. */
  place?: Place
}

/** `key` asked for from outside the map: by a link, or by "Show on map". */
export const askedFor = (open: Open | undefined, key: string, place?: Place): Open => ({
  asked: (open?.asked ?? 0) + 1,
  key,
  place,
})

/** What a narrowed map must keep. Parking is never narrowed. */
export function entityOf(key = ''): OpenEntity {
  const [kind, id] = key.split('-')
  if (kind === 'area') return { id: Number(id), kind: 'areas' }
  return kind === 'block' ? { id: Number(id), kind: 'blocks' } : null
}

/** The open place as the map draws it, or as it was opened while its area exists: a filter can leave an area without a
 *  marker, and a sync must not close its sheet. */
export function openPlace(
  open: Open | undefined,
  drawn: undefined | { areas: readonly AreaRow[]; places: Place[] },
): Place | undefined {
  if (open == null || drawn == null) return undefined
  const { key, place } = open
  const { areas, places } = drawn
  return places.find((one) => one.key === key) ?? (areas.some(({ nid }) => `area-${nid}` === key) ? place : undefined)
}

/** What the camera moves for. A tap is no request. */
export const requestOf = (open: Open | undefined): undefined | { key: string; request: number } =>
  open?.asked == null ? undefined : { key: open.key, request: open.asked }

/** `open` with its place once the map has it: a link names one before the map is read. */
export const settled = (open: Open | undefined, place: Place | undefined): Open | undefined =>
  open == null || open.place != null || place == null ? open : { ...open, place }
