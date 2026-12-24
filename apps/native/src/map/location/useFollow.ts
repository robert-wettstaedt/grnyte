import { toMercator } from '@grnyte/shared/geo/mercator'
import type { createCamera } from '@grnyte/shared/map/camera'
import { useEffect, useEffectEvent } from 'react'
import { freeView } from '../camera/free'
import type { createView, Padding } from '../camera/view'
import { circleZoom } from './features'
import type { MapLocation } from './read/useLocation'

type View = ReturnType<typeof createView>

/** The camera's location rules for a map: an allowed press claims it, a position that stops coming releases it, and
 *  every fix in between moves it. The reader lands in the middle of what `covered` leaves free. Answers the location
 *  button's press. */
export function useFollow(
  camera: ReturnType<typeof createCamera>,
  view: View,
  location: MapLocation,
  [width, height]: [number, number],
  covered: Padding,
) {
  const { position, shown } = location
  const [long, lat] = position?.at ?? []
  const [top, right, bottom, left] = covered
  // An approximate location has no dot: its whole circle stays in view.
  const whole = circleZoom(position, Math.min(width - left - right, height - top - bottom))
  const free = freeView(view, covered, whole)
  const onFix = useEffectEvent(() => {
    if (position != null) camera.followFix(free, toMercator(position.at))
  })
  // Also when the free part changes: the reader stands still while a sheet rises or the phone turns.
  useEffect(() => onFix(), [long, lat, whole, width, height, top, right, bottom, left])
  // The reader took the permission back, the watch stopped, or the map left the view.
  const onHidden = useEffectEvent(() => camera.followEnded())
  useEffect(() => {
    if (!shown) onHidden()
  }, [shown])

  /** Answers whether the map now follows: only then is the camera claimed, so a refusal moves nothing. */
  return async () => {
    const allowed = await location.locate()
    if (allowed) camera.locatePressed(free, position == null ? null : toMercator(position.at))
    return allowed
  }
}
