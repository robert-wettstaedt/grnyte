import { useState } from 'react'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { CreditText } from '../../../map/layers/credits/CreditText'
import { blockImage } from '../../../map/markers/images/images'
import { EMPTY } from '../../../map/style'
import { useMapTheme, useScheme } from '../../../map/useMapTheme'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import type { FeedEntity } from '../../rows/entity'
import { Picture } from './Picture'

const HEIGHT = 120
/** How far it grows with large text. The credit no further, or its lines would cover the marker. */
const GROWS = 2

/** Where a new block stands: its marker on a still picture of the map, or on the empty ground until there is one. */
export function BlockMap({ at }: { at: NonNullable<FeedEntity['geolocation']> }) {
  const scheme = useScheme()
  const { fontScale, scale } = useWindowDimensions()
  const height = HEIGHT * Math.min(Math.max(fontScale, 1), GROWS)
  const [width, setWidth] = useState(0)
  const { estimated, lat, long } = at
  const marker = blockImage(estimated ? '?' : '', useMapTheme()).source
  const options = { dark: scheme === 'dark', height, lat, long, width }
  const name = JSON.stringify(options)

  return (
    <View
      onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))}
      style={[styles.map, { backgroundColor: EMPTY[scheme], height }]}
    >
      {width > 0 && <Picture {...options} key={name} name={name} />}
      {/* Only a change of the marker fades. When the map goes, its fade would hold the row open. */}
      <LayoutAnimationConfig skipEntering skipExiting>
        <Animated.View {...SWAP} key={estimated ? 'guess' : 'exact'} style={[StyleSheet.absoluteFill, styles.map]}>
          {/* Android fades an image in by itself. */}
          <Image fadeDuration={0} source={marker} style={{ height: marker.height, width: marker.width }} />
        </Animated.View>
      </LayoutAnimationConfig>
      <View style={styles.credit}>
        {/* Android keeps a text's old layout at a new density, which would cut the credit off. */}
        <CreditText grows={GROWS} key={scale} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  credit: { alignItems: 'flex-end', bottom: 4, left: 4, position: 'absolute', right: 4 },
  map: { alignItems: 'center', justifyContent: 'center' },
})
