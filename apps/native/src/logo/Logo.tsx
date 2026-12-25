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
export function Logo({ size, time }: { size: number; time: SharedValue<number> }) {
  const faces = [useLit(time, 0), useLit(time, 1), useLit(time, 2), useLit(time, 3), useLit(time, 4)]
  return (
    // Smart Invert leaves the logo's colours alone, as it does a picture's.
    <Canvas accessibilityIgnoresInvertColors style={{ height: size, width: size }}>
      <Group transform={[{ scale: size / BOX }]}>
        <Path color={TILE_FILL} path={TILE} />
        {faces.map((color, face) => (
          <Path color={color} key={FACES[face]} path={FACES[face]} />
        ))}
      </Group>
    </Canvas>
  )
}

/** A face's colour at a time of the entrance. */
function useLit(time: SharedValue<number>, face: number) {
  return useDerivedValue(() => lit(CHANNELS[face], light(time.get(), face)))
}
