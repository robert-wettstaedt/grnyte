import { buildGradeDonutSvg, countSvg } from '@grnyte/shared/map/markers/donut'
import {
  CROWDED_DOT_SIZE,
  MARKER_OUTLINE_WIDTH,
  MARKER_SIZE,
  PARKING_CORNER_RADIUS,
  PARKING_GLYPH,
  PREVIEW_DOT_SIZE,
  SELECTED_RING_WIDTH,
  SELECTED_SCALE,
  SHADOW_WIDTH,
  type MapTheme,
} from '@grnyte/shared/map/markers/look'

// Imports nothing from OpenLayers: feed cards draw these too, and would pull the whole library in.

const COUNT_SIZE = 11

/** Stacked shapes make the shadow: a filter needs an id, and these are also put straight into a page. */
const SHADOW_STEPS = 4
const SHADOW_STEP_OPACITY = 0.2
const SHADOW_DROP = 0.75

interface Plate {
  /** Draws in a box of `size` units. */
  content?: string
  corner: number
  fill?: string
  outline?: string
  ring?: string
  size: number
}

/** `ring` is the selection's colour, and makes the marker larger. */
export function blockMarkerSvg(text: string, theme: MapTheme, ring?: string): string {
  const size = MARKER_SIZE.block
  const fontSize = Math.min(COUNT_SIZE, 36 / text.length)
  const count = countSvg(text, { center: size / 2, color: theme.blockText, fontSize })
  return plate(theme, {
    content: text === '' ? '' : count,
    corner: size / 2,
    fill: theme.block,
    outline: theme.markerOutline,
    ring,
    size,
  })
}

export function donutMarkerSvg(
  kind: 'area' | 'sector',
  grades: Map<number, number>,
  count: number,
  theme: MapTheme,
  ring?: string,
): string {
  const size = MARKER_SIZE[kind]
  const content = buildGradeDonutSvg(grades, count, size)
  return plate(theme, { content, corner: size / 2, outline: theme.donutOutline, ring, size })
}

export function parkingMarkerSvg(theme: MapTheme, ring?: string): string {
  const { path, strokeWidth } = PARKING_GLYPH
  const glyph =
    `<path d="${path}" fill="none" stroke="${theme.markerText}" stroke-width="${strokeWidth}" ` +
    `stroke-linecap="round" stroke-linejoin="round"/>`
  return plate(theme, {
    content: glyph,
    corner: PARKING_CORNER_RADIUS,
    fill: theme.parking,
    outline: theme.parkingOutline,
    ring,
    size: MARKER_SIZE.parking,
  })
}

/** A shape on its outline or the selection ring, and that on the theme's shadow. */
function plate(theme: MapTheme, { content = '', corner, fill, outline, ring, size }: Plate): string {
  const { shadow } = theme
  const scale = ring == null ? 1 : SELECTED_SCALE
  const inner = size * scale
  const edged = inner + 2 * MARKER_OUTLINE_WIDTH
  const rim = ring == null ? edged : inner + 2 * SELECTED_RING_WIDTH
  const total = Math.ceil(shadow == null ? rim : rim + 2 * SHADOW_WIDTH)
  const layer = (side: number, color?: string, opacity = 1) => {
    if (color == null) return ''
    const edge = (total - side) / 2
    const radius = corner * scale + (side - inner) / 2
    return (
      `<rect x="${edge}" y="${edge}" width="${side}" height="${side}" rx="${radius}" ` +
      `fill="${color}" fill-opacity="${opacity}"/>`
    )
  }
  const outer = ring == null && outline == null ? inner : rim
  const spread = (total - 2 * SHADOW_DROP - outer) / SHADOW_STEPS
  const shade = Array.from({ length: SHADOW_STEPS }, (_, step) =>
    layer(outer + spread * (step + 1), shadow, SHADOW_STEP_OPACITY),
  )
  // On a ring, a thin outline would only be a second one.
  const line = ring != null && shadow != null ? undefined : outline
  const edge = (total - inner) / 2
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}">` +
    `<g transform="translate(0 ${SHADOW_DROP})">${shade.join('')}</g>` +
    layer(rim, ring) +
    layer(edged, line) +
    layer(line == null ? edged : edged - 2 * theme.outlineWidth, fill) +
    `<g transform="translate(${edge} ${edge}) scale(${scale})">${content}</g></svg>`
  )
}

export const svgUri = (svg: string): string => 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)

/** A block without room for its marker. */
export const dotSvg = (theme: MapTheme): string =>
  plate(theme, {
    corner: CROWDED_DOT_SIZE / 2,
    fill: theme.block,
    outline: theme.markerOutline,
    size: CROWDED_DOT_SIZE,
  })

export const previewSvg = (theme: MapTheme): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${PREVIEW_DOT_SIZE}" height="${PREVIEW_DOT_SIZE}">` +
  `<circle cx="50%" cy="50%" r="50%" fill="${theme.hullOutline}"/></svg>`
