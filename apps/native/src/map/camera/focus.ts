import type { MapFocus } from '@grnyte/shared/map/camera'
import { boxFocus, pointFocus } from '@grnyte/shared/map/focus'
import type { Place } from '../markers/places/places'
import type { Padding } from './view'

const point = ([long, lat]: [number, number]) => ({ lat, long })

/** How a place opened from outside the map is framed: an area or sector by its drawn outline. */
export const focusOf = ({ at, hull }: Place, padding: Padding): MapFocus | null =>
  hull == null ? pointFocus(point(at), padding) : boxFocus(hull.map(point), padding)
