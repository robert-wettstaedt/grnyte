import { fade } from '@grnyte/shared/map/markers/fade'
import type { LonLat } from '@grnyte/shared/map/markers/hull'
import {
  HULL_ORDER,
  HULL_TINT_OPACITY,
  LABEL_PRIORITY,
  MAP_THEMES,
  MARKER_ORDER,
  MARKER_SIZE,
  PREVIEW_OPACITY,
  SHADOW_WIDTH,
  type MapTheme,
  type MarkerKind,
} from '@grnyte/shared/map/markers/look'
import { labelZooms, markerRadius, markerZooms, type TapTarget } from '@grnyte/shared/map/markers/tap'
import Point from 'ol/geom/Point.js'
import ImageState from 'ol/ImageState.js'
import { fromLonLat } from 'ol/proj.js'
import { Fill, Stroke, Style, Text } from 'ol/style.js'
import { pictureIcon, pictureOf } from './sheet'
import { blockMarkerSvg, donutMarkerSvg, dotSvg, parkingMarkerSvg, previewSvg } from './svg'

export interface MapLook {
  dark: boolean
  primary: string
  /** The selected marker's `key`. */
  selected?: string
  zoom: number
}

export interface MapMarker extends TapTarget {
  at: LonLat
  /** Its routes. */
  count: number
  estimated?: boolean
  /** For an area or sector: just below its outline. */
  foot?: LonLat
  grades: Map<number, number>
  /** Absent where a tap leads nowhere, as on the reorder map. */
  id?: number
  /** An area or sector with a single spot: once its block shows there is nothing left to outline. */
  lone?: boolean
  name: string
}

export const nameFont = (kind: MarkerKind) => `600 ${kind === 'area' ? 13 : 12}px sans-serif`

/** From the marker's edge to the lower edge of the name, halo included. */
export const NAME_HEIGHT = 23

const HALO_WIDTH = 3
/** OpenLayers counts the halo and the shadow as part of the boxes that must not touch. */
const nameGap = (theme: MapTheme) => HALO_WIDTH + (theme.shadow == null ? 2 : SHADOW_WIDTH + 1)
const HULL_SHADOW_OPACITY = 0.22

const DOT_Z = 1
const SELECTED_Z = 10
/** Above the dots and previews, highest for the kind that comes first in `order`. */
const zOf = (order: MarkerKind[], kind: MarkerKind) => DOT_Z + order.length - order.indexOf(kind)

/** A tenth is as fine as a fade needs, and keeps the number of cached styles small. */
const tenth = (opacity: number) => Math.round(opacity * 10) / 10

const withAlpha = (hex: string, alpha: number) => {
  const channel = (at: number) => Number.parseInt(hex.slice(at, at + 2), 16)
  return `rgba(${channel(1)}, ${channel(3)}, ${channel(5)}, ${alpha})`
}

const themeOf = ({ dark }: MapLook) => MAP_THEMES[dark ? 'dark' : 'light']

// Per marker, so its styles and pictures go when its data does.
const cache = new WeakMap<MapMarker, Map<string, unknown>>()
/** What each marker last drew with all its pictures loaded. */
const lastDrawn = new WeakMap<MapMarker, Style[]>()

/** Round corners look the same this thin, and take a phone's graphics chip twice as long. */
const HULL_JOIN = 'bevel'
/** Below this many pixels across an outline is all line and no hull, and a crowded region has thousands of them. */
const SPECK_SIZE = 8

/** In dark mode, a wider line under the outline of a hull in full view, for light relief. */
function hullShadow(
  marker: MapMarker,
  look: MapLook,
  line: { opacity: number; width: number; zIndex: number },
): Style[] {
  const { shadow } = themeOf(look)
  if (shadow == null) return []
  const { opacity, width, zIndex } = line
  const color = withAlpha(shadow, opacity * HULL_SHADOW_OPACITY)
  const stroke = () => new Stroke({ color, lineJoin: HULL_JOIN, width: width + SHADOW_WIDTH })
  return [cached(marker, ['shadow', opacity, width, zIndex].join(), () => new Style({ stroke: stroke(), zIndex }))]
}

const speck = (marker: MapMarker, color: string, zIndex: number) =>
  cached(marker, ['speck', color, zIndex].join(), () => new Style({ fill: new Fill({ color }), zIndex }))

/** Whether its own marker hides the hull: two thirds of it, because a hull is not always centred under it. */
const isCovered = (marker: MapMarker, { selected, zoom }: MapLook, across: number) =>
  across < (MARKER_SIZE[marker.kind] * 2) / 3 && fade('marker', zoom, markerZooms(marker, selected)) === 1

/** The outline and tint of an area or sector, on its hull, which is `across` pixels on screen. */
export function hullStyle(marker: MapMarker, look: MapLook, across = Infinity): Style[] {
  const selected = marker.key === look.selected
  const zooms = markerZooms(marker, look.selected)
  const tint = tenth(fade('tint', look.zoom, zooms))
  const full = tenth(fade(marker.lone && !selected ? 'tint' : 'outline', look.zoom, zooms))
  const outline = full + PREVIEW_OPACITY * tenth(fade('preview', look.zoom, zooms))
  if (outline === 0 || isCovered(marker, look, across)) return []
  const strong = selected && full === 1
  const width = strong ? 2.5 : full >= 0.5 ? 1.25 : 1
  const zIndex = selected ? SELECTED_Z : zOf(HULL_ORDER, marker.kind)
  const line = strong ? look.primary : withAlpha(themeOf(look).hullOutline, outline)
  if (across < SPECK_SIZE) return [speck(marker, line, zIndex)]
  return [
    ...(full === 0 ? [] : hullShadow(marker, look, { opacity: outline, width, zIndex })),
    cached(marker, ['hull', tint, outline, selected && look.primary, look.dark].join(), () => {
      const theme = themeOf(look)
      return new Style({
        fill: tint === 0 ? undefined : new Fill({ color: withAlpha(theme.hullTint, tint * HULL_TINT_OPACITY) }),
        stroke: new Stroke({
          color: line,
          lineJoin: HULL_JOIN,
          width,
        }),
        zIndex,
      })
    }),
  ]
}

export function labelStyle(marker: MapMarker, look: MapLook): Style[] {
  const selected = marker.key === look.selected
  const opacity = tenth(fade('label', look.zoom, labelZooms(marker, look.selected)))
  if (opacity === 0) return []
  // Its marker gone, the name takes the middle: below the marker's place can lie outside a small outline.
  const alone = tenth(fade('marker', look.zoom, markerZooms(marker, look.selected))) === 0
  // Selected, it always shows, and in the middle it would sit on its own blocks.
  const foot = alone && selected && marker.foot != null ? new Point(fromLonLat(marker.foot)) : undefined
  return [
    cached(marker, ['label', opacity, alone, selected, look.dark].join(), () => {
      const theme = themeOf(look)
      return new Style({
        geometry: foot,
        text: new Text({
          declutterMode: selected ? 'obstacle' : 'declutter',
          fill: new Fill({ color: withAlpha(theme.label, opacity) }),
          font: nameFont(marker.kind),
          offsetY: foot != null ? HALO_WIDTH + 1 : alone ? 0 : markerRadius(marker, look.selected) + nameGap(theme),
          stroke: new Stroke({ color: withAlpha(theme.halo, opacity), width: HALO_WIDTH }),
          text: marker.name,
          textBaseline: alone && foot == null ? 'middle' : 'top',
        }),
        zIndex: selected ? SELECTED_Z : zOf(LABEL_PRIORITY, marker.kind),
      })
    }),
  ]
}

export function markerStyle(marker: MapMarker, look: MapLook): Style[] {
  const selected = marker.key === look.selected
  const zooms = markerZooms(marker, look.selected)
  const styles: Style[] = []
  const add = (part: string, opacity: number, zIndex: number, solid: boolean, svg: () => string) => {
    if (opacity === 0) return
    // One that is nearly gone must not hide names; one that OpenLayers may hide would blink.
    const declutterMode = solid && opacity >= 0.5 ? 'obstacle' : 'none'
    const looks = [part, selected && look.primary, look.dark, devicePixelRatio].join()
    styles.push(
      cached(marker, `${looks},${opacity}`, () => {
        // Writing the SVG is the slow part, and a fade asks for ten opacities of the same one.
        const picture = cached(marker, looks, () => pictureOf(svg()))
        return new Style({ image: pictureIcon(picture, { declutterMode, opacity }), zIndex })
      }),
    )
  }

  if (marker.kind === 'block') {
    const preview = tenth(PREVIEW_OPACITY * fade('preview', look.zoom, marker.zooms))
    add('preview', preview, 0, false, () => previewSvg(themeOf(look)))
    // Its own marker's parent: it hands over the way a sector does to its blocks.
    const dot = { fullFrom: marker.zooms.fullFrom, handover: zooms.fullFrom }
    if (zooms !== marker.zooms)
      add('dot', tenth(fade('marker', look.zoom, dot)), DOT_Z, true, () => dotSvg(themeOf(look)))
  }
  const zIndex = selected ? SELECTED_Z : zOf(MARKER_ORDER, marker.kind)
  add('full', tenth(fade('marker', look.zoom, zooms)), zIndex, true, () => fullSvg(marker, look))
  // OpenLayers draws nothing for a picture still loading, so the last look stays under it until then.
  if (styles.some((style) => style.getImage()?.getImageState() !== ImageState.LOADED)) {
    return [...(lastDrawn.get(marker) ?? []), ...styles]
  }
  lastDrawn.set(marker, styles)
  return styles
}

function cached<T>(marker: MapMarker, key: string, build: () => T): T {
  let all = cache.get(marker)
  if (all == null) cache.set(marker, (all = new Map()))
  let one = all.get(key) as T | undefined
  if (one == null) all.set(key, (one = build()))
  return one
}

function fullSvg(marker: MapMarker, look: MapLook): string {
  const theme = themeOf(look)
  const ring = marker.key === look.selected ? look.primary : undefined
  if (marker.kind === 'parking') return parkingMarkerSvg(theme, ring)
  if (marker.kind === 'block') return blockMarkerSvg(marker.estimated ? '?' : String(marker.count), theme, ring)
  return donutMarkerSvg(marker.kind, marker.grades, marker.count, theme, ring)
}
