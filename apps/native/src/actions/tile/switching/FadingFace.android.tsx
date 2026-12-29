import { Host } from '@expo/ui'
import { Box, type BoxProps } from '@expo/ui/jetpack-compose'
import { fillMaxSize, padding } from '@expo/ui/jetpack-compose/modifiers'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import type { SwitchingProps } from '../look/look'
import { EDGE, useTileLook } from '../look/useTileLook.android'
import { TileFace } from '../TileFace'
import { fade } from './fade'

// The toggle's own padding, which stands beside the words of a labelled tile.
const START: BoxProps = { contentAlignment: 'centerStart', modifiers: [fillMaxSize(), padding(EDGE + 16, 0, 0, 0)] }
const MIDDLE: BoxProps = { contentAlignment: 'center', modifiers: [fillMaxSize()] }

/** One of the two faces of a tile that switches, seen while it is `shown`. */
export function FadingFace({ shown, ...face }: SwitchingProps & { shown: boolean }) {
  const still = useReducedMotion()
  const { host, look } = useTileLook(face)
  return (
    // It keeps its own width while it leaves, or its icon would jump where a number comes or goes.
    <Animated.View style={[styles.face, host ?? styles.whole, { opacity: Number(shown) }, fade('opacity', still)]}>
      <Host style={StyleSheet.absoluteFill}>
        <Box {...(face.labelled ? START : MIDDLE)}>
          <TileFace {...face} ink={look.ink} />
        </Box>
      </Host>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  face: { bottom: 0, left: 0, position: 'absolute', top: 0 },
  whole: { right: 0 },
})
