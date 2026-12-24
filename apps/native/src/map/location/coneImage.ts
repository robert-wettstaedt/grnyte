import { ImageFormat, Skia, TileMode } from '@shopify/react-native-skia'
import { PixelRatio } from 'react-native'
import type { MarkerImage } from '../markers/images/images'
import { POSITION } from '../style'

/** A beam as map apps draw it: 70 degrees wide, strongest at the dot and gone 44 points out. */
const SIZE = 96
const REACH = 44
const WEDGE = 'M48 48 L22.763 11.957 A44 44 0 0 1 73.237 11.957 Z'
const STOPS = [9 / REACH, 1]

/** The direction the screen points, as an image that points up: the layer turns it. */
export function coneImage(): MarkerImage {
  const density = PixelRatio.get()
  const surface = Skia.Surface.Make(SIZE * density, SIZE * density)
  const wedge = Skia.Path.MakeFromSVGString(WEDGE)
  if (surface == null || wedge == null) throw new Error('Skia refused the cone')
  const [red, green, blue] = Skia.Color(POSITION.dot)
  const shade = (opacity: number) => Float32Array.of(red, green, blue, opacity)
  const paint = Skia.Paint()
  paint.setAntiAlias(true)
  paint.setShader(
    Skia.Shader.MakeRadialGradient({ x: SIZE / 2, y: SIZE / 2 }, REACH, [shade(0.6), shade(0)], STOPS, TileMode.Clamp),
  )
  const canvas = surface.getCanvas()
  canvas.scale(density, density)
  canvas.drawPath(wedge, paint)
  surface.flush()
  const png = surface.makeImageSnapshot().encodeToBase64(ImageFormat.PNG, 100)
  return { source: { height: SIZE, scale: density, uri: `data:image/png;base64,${png}`, width: SIZE } }
}
