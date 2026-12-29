import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { OldPlace } from '../../../../../feed/change/location/OldPlace'
import type { Spot } from '../../../../../feed/place/map/frame'
import { GROWS, growthOf } from '../../../../../feed/place/map/growth'
import { useReducedMotion } from '../../../../../loading/reducedMotion'
import { blockImage } from '../../../../../map/markers/images/images'
import { useMapTheme } from '../../../../../map/useMapTheme'
import { useTheme } from '../../../../../theme/useTheme'
import { SWAP } from '../../../../../ui/motion/useLayoutMotion'
import { GAP, LINE } from './room'

interface Props {
  /** Its name stands above it, not below. */
  above: boolean
  at: Spot
  chosen: boolean
  estimated: boolean
  name: string
  /** The chosen version stands on the same spot, and this outline would peek out from under it. */
  under: boolean
}

/** One version of a location on the map, with its name: the block's marker for the chosen one, else its dashed outline. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories in `BothMap`
export function NamedSpot({ above, at, chosen, estimated, name, under }: Props) {
  const colors = useTheme()
  const theme = useMapTheme()
  const still = useReducedMotion()
  const { fontScale, scale } = useWindowDimensions()
  const height = LINE * growthOf(fontScale)
  const marker = blockImage(estimated ? '?' : '', theme, { density: scale }).source
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: chosen ? 1 : 0 }]}>
      {/* It stays below the marker, which fades over it: two that swap would both be half gone midway. */}
      {!under && <OldPlace at={at} kind="block" />}
      {/* Only a switch fades: the marker comes with its map, and a fade as the map goes would hold the row open. */}
      <LayoutAnimationConfig skipEntering skipExiting>
        {chosen && (
          <Animated.View
            {...SWAP}
            key={estimated ? 'guess' : 'exact'}
            style={{ left: at.x - marker.width / 2, position: 'absolute', top: at.y - marker.height / 2 }}
          >
            {/* Android fades an image in by itself. */}
            <Image fadeDuration={0} source={marker} style={{ height: marker.height, width: marker.width }} />
          </Animated.View>
        )}
      </LayoutAnimationConfig>
      <View
        style={[
          styles.line,
          { height, left: at.x, top: above ? at.y - GAP - height : at.y + GAP },
          above && styles.above,
        ]}
      >
        <Animated.Text
          maxFontSizeMultiplier={GROWS}
          numberOfLines={1}
          style={[
            styles.name,
            chosen
              ? { backgroundColor: colors.tint, color: colors.onTint }
              : { backgroundColor: theme.halo, color: theme.label },
            { transitionDuration: still ? 0 : 200, transitionProperty: ['backgroundColor', 'color'] },
          ]}
        >
          {name}
        </Animated.Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  above: { justifyContent: 'flex-end' },
  line: { alignItems: 'center', marginLeft: '-25%', paddingHorizontal: 4, position: 'absolute', width: '50%' },
  name: {
    borderRadius: 4,
    fontSize: 12,
    fontWeight: '600',
    lineHeight: LINE,
    overflow: 'hidden',
    paddingHorizontal: 6,
  },
})
