import { blockCount, buildGradeDonutSvg, DONUT_CENTER, donutCount, type Count } from '@grnyte/shared/map/markers/donut'
import {
  MARKER_SIZE,
  PARKING_GLYPH,
  plateLayers,
  plateOf,
  type MapTheme,
  type Plate,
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

interface Look {
  /** For a picture that stays on screen: the current display density, which React Compiler then sees change. */
  density?: number
  /** The selection's colour. */
  ring?: string
}

const FAMILY = Platform.select({ default: 'sans-serif', ios: 'Helvetica' })

const fonts = new Map<string, SkFont>()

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

/** A block's marker with this text on it. */
export function blockImage(text: string, theme: MapTheme, look?: Look): MarkerImage {
  const count = blockCount(text, theme.blockText)
  return plate(theme, plateOf('block', theme), (canvas) => drawCount(canvas, count), look)
}

/** A place's marker, count included: as map text a covered count would show through its neighbour. */
export function markerImage(place: Place, theme: MapTheme, ring?: string): MarkerImage {
  if (place.kind === 'parking') return parkingImage(theme, { ring })
  if (place.kind === 'block') return blockImage(place.text ?? '', theme, { ring })
  return donut(place, theme, ring)
}

export function parkingImage(theme: MapTheme, look?: Look): MarkerImage {
  const path = Skia.Path.MakeFromSVGString(PARKING_GLYPH.path)
  if (path == null) throw new Error('Skia refused the parking glyph')
  const paint = paintOf(theme.markerText)
  paint.setStyle(PaintStyle.Stroke)
  paint.setStrokeWidth(PARKING_GLYPH.strokeWidth)
  paint.setStrokeCap(StrokeCap.Round)
  paint.setStrokeJoin(StrokeJoin.Round)
  return plate(theme, plateOf('parking', theme), (canvas) => canvas.drawPath(path, paint), look)
}

function donut({ count, grades, kind }: Place, theme: MapTheme, ring?: string): MarkerImage {
  const size = MARKER_SIZE[kind]
  const svg = Skia.SVG.MakeFromString(buildGradeDonutSvg(grades, count, size, false))
  if (svg == null) throw new Error('Skia refused the donut')
  return plate(
    theme,
    plateOf(kind, theme),
    (canvas) => {
      canvas.drawSvg(svg, size, size)
      drawCount(canvas, donutCount(count), size / (2 * DONUT_CENTER))
    },
    { ring },
  )
}

/** `unit` is the points one unit of the count's box takes. Drawn here: Skia ignores an SVG's vertical text alignment. */
function drawCount(canvas: SkCanvas, { center, color, fontSize, text }: Count, unit = 1) {
  // As shapes: the font's own measure is in whole points, which puts a "1" visibly beside the middle.
  const digits = Skia.Path.MakeFromText(text, 0, 0, fontOf(fontSize * unit, 'bold'))
  if (digits == null) return
  const box = digits.computeTightBounds()
  canvas.translate(center * unit - box.x - box.width / 2, center * unit - box.y - box.height / 2)
  canvas.drawPath(digits, paintOf(color))
}

/** `content` draws in a box of the plate's size. */
function plate(
  theme: MapTheme,
  shape: Plate,
  content?: (canvas: SkCanvas) => void,
  { density = PixelRatio.get(), ring }: Look = {},
): MarkerImage {
  const { inset, layers, scale, total } = plateLayers(theme, shape, ring)
  const surface = Skia.Surface.Make(Math.ceil(total * density), Math.ceil(total * density))
  if (surface == null) throw new Error('no Skia surface')
  const canvas = surface.getCanvas()
  canvas.scale(density, density)
  for (const { color, opacity, radius, side, x, y } of layers) {
    canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x, y, side, side), radius, radius), paintOf(color, opacity))
  }
  if (content != null) {
    canvas.translate(inset, inset)
    canvas.scale(scale, scale)
    content(canvas)
  }
  surface.flush()
  const png = surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG, 100)
  return { source: { height: total, scale: density, uri: `data:image/png;base64,${png}`, width: total } }
}

/** A block without room for its marker. */
export const dotImage = (theme: MapTheme): MarkerImage => plate(theme, plateOf('dot', theme))

/** How wide MapLibre draws a name, near enough: it only decides where names go. */
export function nameWidth(name: string, fontSize: number): number {
  return fontOf(fontSize, '600').measureText(name).width
}
