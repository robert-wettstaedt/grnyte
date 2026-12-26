import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { LOGO_FILLS } from '../theme/brandArt'
import { BOX, SHAPES } from './faces'
import { light, lit } from './light'

const [TILE, ...FACES] = SHAPES
const [TILE_FILL, ...FACE_FILLS] = LOGO_FILLS
// The faces' fills as channels from 0 to 1, which a worklet can brighten.
const CHANNELS = FACE_FILLS.map((fill) => Array.from(Skia.Color(fill)))

/** grnyte's logo, drawn from its shapes. While `time` runs through the entrance, a light passes over its five faces. */
export function Logo({
  glows,
  size,
  time,
}: {
  /** How bright a touch makes each face, where 1 is its own colour. */
  glows?: SharedValue<number>[]
  size: number
  time: SharedValue<number>
}) {
  const faces = [
    useLit(time, 0, glows),
    useLit(time, 1, glows),
    useLit(time, 2, glows),
    useLit(time, 3, glows),
    useLit(time, 4, glows),
  ]
  return (
    // Smart Invert leaves the logo's colours alone, as it does a picture's. The warm-up paints the logo in its page's first
    // frame: Android takes the splash away at once, and the canvas itself draws up to three frames later.
    <Canvas accessibilityIgnoresInvertColors androidWarmup style={{ height: size, width: size }}>
      <Group transform={[{ scale: size / BOX }]}>
        <Path color={TILE_FILL} path={TILE} />
        {faces.map((color, face) => (
          <Path color={color} key={FACES[face]} path={FACES[face]} />
        ))}
      </Group>
    </Canvas>
  )
}

/** A face's colour under the brighter of two lights: the entrance's at a time, and a touch's. */
function useLit(time: SharedValue<number>, face: number, glows?: SharedValue<number>[]) {
  return useDerivedValue(() => lit(CHANNELS[face], Math.max(light(time.get(), face), glows?.[face].get() ?? 1)))
}
