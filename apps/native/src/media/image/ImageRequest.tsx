import { Image, type ImageStyle } from 'expo-image'
import { useState } from 'react'
import { Platform, type StyleProp } from 'react-native'
import type { Source } from '../sources'

export type RequestProps = {
  fit: 'contain' | 'cover'
  onLoaded?: (aspect: number) => void
  /** The original, for an image zoomed into: it stays off the disk. */
  original?: boolean
  source: Source
  style?: StyleProp<ImageStyle>
  /** How long it takes to appear over what is behind it, in ms. */
  transition?: number
}

/** One request. It fails as what it started as: a renewal while it hung was never tried. */
export function ImageRequest({
  fit,
  onFailed,
  onLoaded,
  original = false,
  source,
  style,
  transition,
  tried,
}: RequestProps & { onFailed: (startedAs: string) => void; tried: string }) {
  const [startedAs] = useState(tried)
  return (
    <Image
      // The button or page around it has the name.
      accessible={false}
      // Android stays under the size it can draw only while it may scale down.
      allowDownscaling={!original || Platform.OS === 'android'}
      // A few originals would push the small images, which work offline, out of the disk cache.
      cachePolicy={original ? 'memory' : 'memory-disk'}
      contentFit={fit}
      onError={() => onFailed(startedAs)}
      onLoad={({ source: { height, width } }) => onLoaded?.(height > 0 ? width / height : 1)}
      pointerEvents="none"
      source={source}
      style={style}
      transition={transition}
    />
  )
}
