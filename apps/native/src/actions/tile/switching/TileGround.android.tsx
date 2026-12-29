import { Box, RNHostView, type BoxProps } from '@expo/ui/jetpack-compose'
import { fillMaxSize, matchParentSize, offset } from '@expo/ui/jetpack-compose/modifiers'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { fade } from './fade'

// Larger than any tile: the toggle leaves a small slot inside its padding, and clips to its moving corners.
const SIZE = { height: 200, width: 800 }
// A hosted view starts at the slot's top, but stands centered sideways.
const COVERING = [matchParentSize(), offset(0, -SIZE.height / 4)]

/** The ground of a tile that switches, as large as the button. Neither Material's toggle nor Expo UI's `background` blends a color. */
export function TileGround({ children, fill, label }: Pick<BoxProps, 'children'> & { fill: string; label: string }) {
  const still = useReducedMotion()
  return (
    <Box modifiers={children ? undefined : [fillMaxSize()]}>
      <RNHostView matchContents modifiers={COVERING}>
        {/* TalkBack's finger meets this view, and only one with a label leads it to the button. `none` would keep it off. */}
        <Animated.View
          accessibilityLabel={label}
          pointerEvents="box-none"
          style={[SIZE, { backgroundColor: fill }, fade('backgroundColor', still)]}
        />
      </RNHostView>
      {children}
    </Box>
  )
}
