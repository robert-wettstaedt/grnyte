import { useState } from 'react'
import { Animated, StyleSheet, type ImageProps, type ImageSourcePropType } from 'react-native'
import { useReducedMotion } from '../reducedMotion'

type Props = {
  image: Omit<ImageProps, 'onLoad' | 'source' | 'style'>
  /** The fade has ended. */
  onLanded: () => void
  /** The file has arrived and the fade starts. */
  onLoaded: () => void
  source: ImageSourcePropType
}

/** An image that fills its parent and fades in once its file has arrived. */
export function Fading({ image, onLanded, onLoaded, source }: Props) {
  const still = useReducedMotion()
  const [opacity] = useState(() => new Animated.Value(0))
  return (
    <Animated.Image
      // Android's own fade would run under ours.
      fadeDuration={0}
      {...image}
      onLoad={() => {
        onLoaded()
        Animated.timing(opacity, { duration: still ? 0 : 200, toValue: 1, useNativeDriver: true }).start(onLanded)
      }}
      source={source}
      style={[StyleSheet.absoluteFill, { height: '100%', opacity, width: '100%' }]}
    />
  )
}
