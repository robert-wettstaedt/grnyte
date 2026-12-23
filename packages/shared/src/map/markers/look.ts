export type MarkerKind = 'area' | 'block' | 'parking' | 'sector'

/** Marker diameters in pixels or points, without the outline. */
export const MARKER_SIZE: Record<MarkerKind, number> = { area: 36, block: 24, parking: 24, sector: 32 }
/** Parking is a rounded square, like the road sign; every other marker is a circle. */
export const PARKING_CORNER_RADIUS = 6
/** The parking "P" as a stroked path in a 24-unit box. Drawn into the image, so it grows with a selected marker. */
export const PARKING_GLYPH = { path: 'M8.2 18V6h4.8a3.6 3.6 0 0 1 0 7.2H8.2', strokeWidth: 2.6 }
export const PREVIEW_DOT_SIZE = 5
/** A block without room for its marker, outline not included. */
export const CROWDED_DOT_SIZE = 10
export const MARKER_OUTLINE_WIDTH = 1.5
/** Around a marker, and half of it on each side of a hull's outline, where the theme has a shadow. */
export const SHADOW_WIDTH = 3
export const SELECTED_SCALE = 1.3
/** From the enlarged shape's edge out, under its light outline. */
export const SELECTED_RING_WIDTH = 5
export const TAP_SIZE = 44

export interface MapTheme {
  block: string
  blockText: string
  /** Around the grade ring of an area or sector. Absent, the grades are the edge. */
  donutOutline?: string
  halo: string
  hullOutline: string
  hullTint: string
  label: string
  markerOutline: string
  markerText: string
  /** At most `MARKER_OUTLINE_WIDTH`. A thinner one leaves the marker as large. */
  outlineWidth: number
  parking: string
  parkingOutline: string
  /** Soft and dark. A region's relief stays light in dark mode, where light edges alone do not show. */
  shadow?: string
}

/** What a marker's image is built on. */
export interface Plate {
  corner: number
  /** Absent for a donut, which brings its own disc. */
  fill?: string
  outline?: string
  size: number
}

/** A rounded square of a plate, in pixels from the image's top left. */
interface PlateLayer {
  color: string
  opacity: number
  radius: number
  side: number
  x: number
  y: number
}

/** `dot` is a block without room for its marker. */
export function plateOf(kind: 'dot' | MarkerKind, theme: MapTheme): Plate {
  const size = kind === 'dot' ? CROWDED_DOT_SIZE : MARKER_SIZE[kind]
  if (kind === 'parking')
    return { corner: PARKING_CORNER_RADIUS, fill: theme.parking, outline: theme.parkingOutline, size }
  if (kind === 'area' || kind === 'sector') return { corner: size / 2, outline: theme.donutOutline, size }
  return { corner: size / 2, fill: theme.block, outline: theme.markerOutline, size }
}

/** The sides of a marker's layers, in pixels: its shape, that on its outline, on its outline or selection ring, and the
 *  image. */
export function plateSizes(size: number, shadow: unknown, selected: boolean) {
  const scale = selected ? SELECTED_SCALE : 1
  const inner = size * scale
  const edged = inner + 2 * MARKER_OUTLINE_WIDTH
  const rim = selected ? inner + 2 * SELECTED_RING_WIDTH : edged
  return { edged, inner, rim, scale, total: Math.ceil(shadow == null ? rim : rim + 2 * SHADOW_WIDTH) }
}

/** Stacked shapes make the shadow: an SVG filter needs an id, and these are also put straight into a page. */
const SHADOW_STEPS = 4
const SHADOW_STEP_OPACITY = 0.2
const SHADOW_DROP = 0.75

/** A plate's layers, bottom to top: the shape on its outline or the selection ring, and that on the theme's shadow.
 *  What is drawn on it starts at `inset` from the image's edges and is `scale` times as large. */
export function plateLayers(theme: MapTheme, { corner, fill, outline, size }: Plate, ring?: string) {
  const { shadow } = theme
  const { edged, inner, rim, scale, total } = plateSizes(size, shadow, ring != null)
  const layers: PlateLayer[] = []
  const add = (side: number, color?: string, { drop = 0, opacity = 1 } = {}) => {
    if (color == null) return
    const edge = (total - side) / 2
    layers.push({ color, opacity, radius: corner * scale + (side - inner) / 2, side, x: edge, y: edge + drop })
  }
  const outer = ring == null && outline == null ? inner : rim
  const spread = (total - 2 * SHADOW_DROP - outer) / SHADOW_STEPS
  for (let step = 1; step <= SHADOW_STEPS; step++)
    add(outer + spread * step, shadow, { drop: SHADOW_DROP, opacity: SHADOW_STEP_OPACITY })
  add(rim, ring)
  // On a ring, a thin outline would only be a second one.
  const line = ring != null && shadow != null ? undefined : outline
  add(edged, line)
  add(line == null ? edged : edged - 2 * theme.outlineWidth, fill)
  return { inset: (total - inner) / 2, layers, scale, total }
}

export const MAP_THEMES: Record<'dark' | 'light', MapTheme> = {
  dark: {
    block: '#475569',
    blockText: '#ffffff',
    halo: '#0f172a',
    hullOutline: '#cbd5e1',
    hullTint: '#cbd5e1',
    label: '#f1f5f9',
    markerOutline: '#94a3b8',
    markerText: '#ffffff',
    outlineWidth: 1,
    parking: '#2450c4',
    parkingOutline: '#93b4f5',
    shadow: '#000000',
  },
  light: {
    block: '#334155',
    blockText: '#ffffff',
    donutOutline: '#ffffff',
    halo: '#ffffff',
    hullOutline: '#334155',
    hullTint: '#334155',
    label: '#1f2937',
    markerOutline: '#ffffff',
    markerText: '#ffffff',
    outlineWidth: MARKER_OUTLINE_WIDTH,
    parking: '#1e40af',
    parkingOutline: '#ffffff',
  },
}

/** Full-view opacity of a hull's tint, and how faint a preview draws; both multiply `fade`. */
export const HULL_TINT_OPACITY = 0.12
export const PREVIEW_OPACITY = 0.45

/** Who keeps its label where two collide, highest first. The selected marker's label beats them all. */
export const LABEL_PRIORITY: MarkerKind[] = ['parking', 'block', 'sector', 'area']

/** Whose outline draws on top where two overlap, and so takes the tap, highest first. */
export const HULL_ORDER: MarkerKind[] = ['sector', 'area']

/** Whose marker draws on top where two overlap, highest first: a parent covers its children until it is gone. */
export const MARKER_ORDER: MarkerKind[] = ['area', 'sector', 'parking', 'block']
