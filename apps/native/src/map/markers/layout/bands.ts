import { SWAP_ZOOMS, type Zooms } from '@grnyte/shared/map/markers/fade'
import type { ExpressionSpecification, FilterSpecification } from '@maplibre/maplibre-gl-style-spec'

/** MapLibre counts zoom on 512 px tiles, the shared rules on 256 px ones. */
export const toNative = (zoom: number) => zoom - 1
export const toShared = (zoom: number) => zoom + 1

const MAX_ZOOM = 24

/** A paint value that follows the zoom: MapLibre's `interpolate`, or a number where nothing changes. */
export type OnZoom = ['interpolate', ['linear'], ['zoom'], ...number[]] | number

/** Every ramp in `fade` ends at one of a shape's own zooms and lasts `SWAP_ZOOMS`, so these stops reproduce it. */
const stopsOf = ({ fullFrom, handover = 0, previewFrom = 0 }: Zooms) =>
  [...new Set([fullFrom, handover, previewFrom].flatMap((zoom) => [zoom - SWAP_ZOOMS, zoom]))]
    .filter((zoom) => zoom > 0)
    .sort((a, b) => a - b)

/** `at`, a mix of this shape's fades, for one layer. A value read from a feature would be sampled at whole zooms only,
 *  which stretches a quarter-level swap to a whole level. */
export function onZoom(zooms: Zooms, at: (zoom: number) => number): OnZoom {
  const stops = stopsOf(zooms)
  const values = stops.map(at)
  if (values.every((value) => value === values[0])) return values[0] ?? at(0)
  return ['interpolate', ['linear'], ['zoom'], ...stops.flatMap((zoom, i) => [toNative(zoom), values[i]])]
}

/** Shapes that fade alike share their layers. Part of layer ids and feature values, so it holds no dot. */
export const bandOf = ({ fullFrom, handover, previewFrom }: Zooms): string =>
  [fullFrom, handover ?? '', previewFrom ?? ''].join('_').replace(/\./g, 'h')

interface Range {
  maxzoom: number
  minzoom: number
}

const range = (from: number, to: number | undefined): Range => ({
  maxzoom: to == null ? MAX_ZOOM : Math.min(MAX_ZOOM, toNative(to)),
  minzoom: Math.max(0, toNative(from)),
})

/** Where a drawn layer is in range: half a level past its fades, because MapLibre loads a layer per whole zoom and one
 *  that ends at its handover leaves no markers for half a second on the way out. */
export const drawnRange = ({ fullFrom, handover }: Zooms): Range =>
  range(fullFrom <= 0 ? 0 : fullFrom - SWAP_ZOOMS - 0.5, handover == null ? undefined : handover + 0.5)

/** Where a marker's unseen copy keeps names away: from the middle of its own swap to the middle of the next. */
export const solidRange = ({ fullFrom, handover }: Zooms): Range =>
  range(fullFrom <= 0 ? 0 : fullFrom - SWAP_ZOOMS / 2, handover == null ? undefined : handover - SWAP_ZOOMS / 2)

// Android reads `icon-padding` as a list and stops on a number; iOS reads a number and stops on a list.
export const noPadding = (os: string): unknown => (os === 'android' ? ['literal', [0]] : 0)

// MapLibre's types name every expression form; these are built from data.
export const expression = (value: unknown) => value as ExpressionSpecification
export const filterOf = (value: unknown) => value as FilterSpecification
export const get = (name: string) => expression(['get', name])

/** What `filter` lets through, without the open place: it is drawn apart. */
export const without = (selected: string | undefined, filter: unknown) =>
  filterOf(['all', filter, ['!=', ['get', 'key'], selected ?? '']])

/** The open place, and the band of each kind of layer that leaves it out. */
export interface Open {
  bands: Record<'band' | 'label', string>
  key: string
}

/** The open place's key for a layer that would draw it. A new filter on every layer of a large map holds a phone up. */
export const openAmong = (property: keyof Open['bands'], band: string, open?: Open) =>
  open?.bands[property] === band ? open.key : undefined

/** The markers or dots of a band, the open place too: its ring covers it, and it never leaves the map on a tap.
 *  Those of the turn `fadingIn` are left to their own layer until they are in. */
export const steadyIn = (property: 'dot' | 'marker', band: string, fadingIn?: 0 | 1) =>
  filterOf(
    fadingIn == null
      ? ['==', ['get', property], band]
      : ['all', ['==', ['get', property], band], ['!=', ['get', 'fresh'], fadingIn]],
  )

/** The features of a band, without the open place. */
export const othersIn = (property: keyof Open['bands'], band: string, open?: Open) =>
  without(openAmong(property, band, open), ['==', ['get', property], band])
