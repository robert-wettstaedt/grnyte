import { buildGradeDonutSvg, DONUT_CENTER } from '@grnyte/shared/map/markers/donut'
import {
  CROWDED_DOT_SIZE,
  MARKER_SIZE,
  PARKING_CORNER_RADIUS,
  PARKING_GLYPH,
  plateSizes,
  type MapTheme,
} from '@grnyte/shared/map/markers/look'
import {
  ImageFormat,
  matchFont,
  PaintStyle,
  Skia,
  StrokeCap,
  StrokeJoin,
  type SkCanvas,
  type SkFont,
} from '@shopify/react-native-skia'
import { PixelRatio, Platform } from 'react-native'
import type { Place } from '../places/places'

/** What MapLibre's `Images` takes for one image. */
export interface MarkerImage {
  source: { height: number; scale: number; uri: string; width: number }
}

const COUNT_SIZE = 11
const DONUT_COUNT = '#1f2937'
// As the web's `svg.ts`: stacked shapes make the shadow.
const SHADOW_STEPS = 4
const SHADOW_STEP_OPACITY = 0.2
const SHADOW_DROP = 0.75

const FAMILY = Platform.select({ default: 'sans-serif', ios: 'Helvetica' })

const fonts = new Map<string, SkFont>()

interface Plate {
  /** Draws in a box of `size` points. */
  content?: (canvas: SkCanvas) => void
  corner: number
  fill?: string
  outline?: string
  size: number
}

/** Kept: matching a font costs more than drawing with it, and a region asks for thousands. */
function fontOf(fontSize: number, fontWeight: '600' | 'bold'): SkFont {
  const key = `${fontWeight}-${fontSize}`
  let font = fonts.get(key)
  if (font == null)
    fonts.set(key, (font = matchFont({ fontFamily: FAMILY, fontSize, fontStyle: 'normal', fontWeight })))
  return font
}

const paintOf = (color: string, opacity = 1) => {
  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  paint.setColor(Skia.Color(color))
  paint.setAlphaf(opacity)
  return paint
}

/** A place's marker, count included: as map text a covered count would show through its neighbour. */
export function markerImage(place: Place, theme: MapTheme, ring?: string): MarkerImage {
  if (place.kind === 'parking') return parking(theme, ring)
  if (place.kind === 'block') return block(place.text ?? '', theme, ring)
  return donut(place, theme, ring)
}

function block(text: string, theme: MapTheme, ring?: string): MarkerImage {
  const size = MARKER_SIZE.block
  const fontSize = Math.min(COUNT_SIZE, 36 / text.length)
  return plate(
    theme,
    {
      content: (canvas) => drawCount(canvas, text, size, fontSize, theme.blockText),
      corner: size / 2,
      fill: theme.block,
      outline: theme.markerOutline,
      size,
    },
    ring,
  )
}

function donut(place: Place, theme: MapTheme, ring?: string): MarkerImage {
  const size = MARKER_SIZE[place.kind]
  // Without its number, which `drawCount` centres.
  const xml = buildGradeDonutSvg(place.grades, place.count, size).replace(/<text[^]*<\/text>/, '')
  const svg = Skia.SVG.MakeFromString(xml)
  if (svg == null) throw new Error('Skia refused the donut')
  const text = String(place.count)
  // The donut's own font size is in its view box, which is two centres wide.
  const fontSize = (Math.min(13, 40 / text.length) * size) / (2 * DONUT_CENTER)
  return plate(
    theme,
    {
      content: (canvas) => {
        canvas.drawSvg(svg, size, size)
        drawCount(canvas, text, size, fontSize, DONUT_COUNT)
      },
      corner: size / 2,
      outline: theme.donutOutline,
      size,
    },
    ring,
  )
}

/** A number in the middle of a box of `size`. Drawn here: Skia ignores an SVG's vertical text alignment. */
function drawCount(canvas: SkCanvas, text: string, size: number, fontSize: number, color: string) {
  // As shapes: the font's own measure is in whole points, which puts a "1" visibly beside the middle.
  const digits = Skia.Path.MakeFromText(text, 0, 0, fontOf(fontSize, 'bold'))
  if (digits == null) return
  const box = digits.computeTightBounds()
  canvas.translate(size / 2 - box.x - box.width / 2, size / 2 - box.y - box.height / 2)
  canvas.drawPath(digits, paintOf(color))
}

function parking(theme: MapTheme, ring?: string): MarkerImage {
  const size = MARKER_SIZE.parking
  return plate(
    theme,
    {
      content: (canvas) => {
        const path = Skia.Path.MakeFromSVGString(PARKING_GLYPH.path)
        if (path == null) return
        const paint = paintOf(theme.markerText)
        paint.setStyle(PaintStyle.Stroke)
        paint.setStrokeWidth(PARKING_GLYPH.strokeWidth)
        paint.setStrokeCap(StrokeCap.Round)
        paint.setStrokeJoin(StrokeJoin.Round)
        canvas.scale(size / 24, size / 24)
        canvas.drawPath(path, paint)
      },
      corner: PARKING_CORNER_RADIUS,
      fill: theme.parking,
      outline: theme.parkingOutline,
      size,
    },
    ring,
  )
}

/** A shape on its outline or the selection ring, and that on the theme's shadow. `ring` is the selection's colour. */
function plate(theme: MapTheme, { content, corner, fill, outline, size }: Plate, ring?: string): MarkerImage {
  const { shadow } = theme
  const { edged, inner, rim, scale, total } = plateSizes(size, shadow, ring != null)
  const density = PixelRatio.get()
  const surface = Skia.Surface.Make(Math.ceil(total * density), Math.ceil(total * density))
  if (surface == null) throw new Error('no Skia surface')
  const canvas = surface.getCanvas()
  canvas.scale(density, density)

  const layer = (side: number, color?: string, opacity = 1) => {
    if (color == null) return
    const edge = (total - side) / 2
    const radius = corner * scale + (side - inner) / 2
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(edge, edge, side, side), radius, radius), paintOf(color, opacity))
  }
  const outer = ring == null && outline == null ? inner : rim
  const spread = (total - 2 * SHADOW_DROP - outer) / SHADOW_STEPS
  canvas.save()
  canvas.translate(0, SHADOW_DROP)
  for (let step = 1; step <= SHADOW_STEPS; step++) layer(outer + spread * step, shadow, SHADOW_STEP_OPACITY)
  canvas.restore()
  layer(rim, ring)
  // On a ring, a thin outline would only be a second one.
  const line = ring != null && shadow != null ? undefined : outline
  layer(edged, line)
  layer(line == null ? edged : edged - 2 * theme.outlineWidth, fill)
  if (content != null) {
    canvas.translate((total - inner) / 2, (total - inner) / 2)
    canvas.scale(scale, scale)
    content(canvas)
  }
  surface.flush()
  const png = surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG, 100)
  return { source: { height: total, scale: density, uri: `data:image/png;base64,${png}`, width: total } }
}

/** A block without room for its marker. */
export const dotImage = (theme: MapTheme): MarkerImage =>
  plate(theme, {
    corner: CROWDED_DOT_SIZE / 2,
    fill: theme.block,
    outline: theme.markerOutline,
    size: CROWDED_DOT_SIZE,
  })

/** How wide MapLibre draws a name, near enough: it only decides where names go. */
export function nameWidth(name: string, fontSize: number): number {
  return fontOf(fontSize, '600').measureText(name).width
}
