import { Image, StyleSheet } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { blockImage } from '../../../map/markers/images/images'
import { useMapTheme } from '../../../map/useMapTheme'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import type { FeedEntity } from '../../rows/entity'
import { StillMap } from './StillMap'

/** Where a block stands: its marker in the middle of a still map. */
export function BlockMap({ at }: { at: NonNullable<FeedEntity['geolocation']> }) {
  const marker = blockImage(at.estimated ? '?' : '', useMapTheme()).source
  return (
    <StillMap points={[at]}>
      {() => (
        // Only a change of the marker fades. When the map goes, its fade would hold the row open.
        <LayoutAnimationConfig skipEntering skipExiting>
          <Animated.View
            {...SWAP}
            key={at.estimated ? 'guess' : 'exact'}
            style={[StyleSheet.absoluteFill, styles.middle]}
          >
            {/* Android fades an image in by itself. */}
            <Image fadeDuration={0} source={marker} style={{ height: marker.height, width: marker.width }} />
          </Animated.View>
        </LayoutAnimationConfig>
      )}
    </StillMap>
  )
}

const styles = StyleSheet.create({
  middle: { alignItems: 'center', justifyContent: 'center' },
})
