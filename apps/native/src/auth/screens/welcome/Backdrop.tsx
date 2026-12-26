import { Canvas, Fill, Shader, Skia } from '@shopify/react-native-skia'
import { StyleSheet, useColorScheme, useWindowDimensions } from 'react-native'
import { useDerivedValue, type SharedValue } from 'react-native-reanimated'
import { RING_COLORS } from '../../../theme/brandArt'
import type { Layout } from './place'
import { RINGS, ringUniforms } from './rings'
import type { Knocks } from './rock/knocks'
import type { Way } from './rock/pull'

// A device's Skia throws where it does not compile the shader. The page then stands on its plain ground.
function compile() {
  try {
    return Skia.RuntimeEffect.Make(RINGS)
  } catch (cause) {
    console.error('[welcome] rings not compiled', cause)
    return null
  }
}
const effect = compile()

const channels = (colors: typeof RING_COLORS.dark) => ({
  bright: Array.from(Skia.Color(colors.bright)),
  high: Array.from(Skia.Color(colors.high)),
  low: Array.from(Skia.Color(colors.low)),
})
const COLORS = { dark: channels(RING_COLORS.dark), light: channels(RING_COLORS.light) }

/** The welcome page's moving background: the rings around the logo. It fills the window behind the page and takes no touches. */
export function Backdrop({
  knocks,
  layout,
  rock,
  scroll,
  size,
  time,
}: {
  knocks: SharedValue<Knocks>
  /** What the page has read of its own layout. */
  layout: SharedValue<Layout>
  /** How far the logo is pulled from its place. */
  rock: SharedValue<Way>
  /** How far the page is scrolled. */
  scroll: SharedValue<number>
  /** The logo's side. */
  size: number
  /** The page's time in seconds. Nothing is drawn while it is negative. */
  time: SharedValue<number>
}) {
  const { height, width } = useWindowDimensions()
  const colors = COLORS[useColorScheme() === 'dark' ? 'dark' : 'light']
  const uniforms = useDerivedValue(() =>
    ringUniforms(time.get(), { ...layout.get(), scroll: scroll.get(), size, window: { height, width } }, colors, {
      knocks: knocks.get(),
      rock: rock.get(),
    }),
  )
  if (!effect) return null
  return (
    <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Fill>
        <Shader source={effect} uniforms={uniforms} />
      </Fill>
    </Canvas>
  )
}
