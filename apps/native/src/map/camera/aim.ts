import type { createCamera } from '@grnyte/shared/map/camera'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import { looksStale, type Position } from '../location/features'
import type { createView } from './view'

/** Brings a tapped spot to the middle of a map one picks on, at the zoom the reader has. The map then stops following. */
export function aimAt(
  camera: ReturnType<typeof createCamera>,
  view: ReturnType<typeof createView>,
  [long, lat]: LonLat,
) {
  camera.readerMoved()
  camera.applyFocus(view, { center: [lat, long], minZoom: 0 }, null)
}

/** Whether a move of the map picks a spot. Following without a position yet, or with an old one, the map does not show
 *  where the reader is. */
export const picksSpot = ({
  byHand,
  following,
  position,
}: {
  byHand: boolean
  following: boolean
  position?: Position
}) => byHand || (following && position != null && !looksStale(position))
