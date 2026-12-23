import { blockCount, buildGradeDonutSvg, countSvg } from '@grnyte/shared/map/markers/donut'
import {
  MARKER_SIZE,
  PARKING_GLYPH,
  plateLayers,
  plateOf,
  PREVIEW_DOT_SIZE,
  type MapTheme,
  type Plate,
} from '@grnyte/shared/map/markers/look'

// Imports nothing from OpenLayers: feed cards draw these too, and would pull the whole library in.

/** `ring` is the selection's colour, and makes the marker larger. */
export function blockMarkerSvg(text: string, theme: MapTheme, ring?: string): string {
  const count = text === '' ? '' : countSvg(text, blockCount(text, theme.blockText))
  return plate(theme, plateOf('block', theme), count, ring)
}

export const donutMarkerSvg = (
  kind: 'area' | 'sector',
  grades: Map<number, number>,
  count: number,
  theme: MapTheme,
  ring?: string,
): string => plate(theme, plateOf(kind, theme), buildGradeDonutSvg(grades, count, MARKER_SIZE[kind]), ring)

export function parkingMarkerSvg(theme: MapTheme, ring?: string): string {
  const { path, strokeWidth } = PARKING_GLYPH
  const glyph =
    `<path d="${path}" fill="none" stroke="${theme.markerText}" stroke-width="${strokeWidth}" ` +
    `stroke-linecap="round" stroke-linejoin="round"/>`
  return plate(theme, plateOf('parking', theme), glyph, ring)
}

/** `content` draws in a box of the plate's size. */
function plate(theme: MapTheme, shape: Plate, content = '', ring?: string): string {
  const { inset, layers, scale, total } = plateLayers(theme, shape, ring)
  const rects = layers.map(
    ({ color, opacity, radius, side, x, y }) =>
      `<rect x="${x}" y="${y}" width="${side}" height="${side}" rx="${radius}" ` +
      `fill="${color}" fill-opacity="${opacity}"/>`,
  )
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}">` +
    rects.join('') +
    `<g transform="translate(${inset} ${inset}) scale(${scale})">${content}</g></svg>`
  )
}

export const svgUri = (svg: string): string => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)

/** A block without room for its marker. */
export const dotSvg = (theme: MapTheme): string => plate(theme, plateOf('dot', theme))

export const previewSvg = (theme: MapTheme): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${PREVIEW_DOT_SIZE}" height="${PREVIEW_DOT_SIZE}">` +
  `<circle cx="50%" cy="50%" r="50%" fill="${theme.hullOutline}"/></svg>`
