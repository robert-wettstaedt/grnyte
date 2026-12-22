import { useState } from 'react'
import {
  StyleSheet,
  View,
  type ImageProps,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { Placeholder } from '../Placeholder'
import { Fading } from './Fading'
import { imagePhase, imageRatio, sourceKey } from './imageState'

type ImageOnly = Omit<ImageProps, 'height' | 'onLoad' | 'source' | 'style' | 'width'>

type Props = ImageOnly & {
  /** The stored pixel size. Without it the box is 4:3. */
  height: null | number | undefined
  /** Nothing while the row that names the file is loading. */
  source: ImageSourcePropType | undefined
  /** The box: give it a width or let it stretch. Its height follows from the ratio. */
  style?: StyleProp<ViewStyle>
  width: null | number | undefined
}

/** An image in a box reserved from its stored size, so nothing moves when it lands. It fades in over its placeholder. */
export function LoadingImage({ height, source, style, width, ...image }: Props) {
  const key = sourceKey(source)
  /** The image whose file has arrived, and the one whose fade has ended. */
  const [loaded, setLoaded] = useState<number | string>()
  const [landed, setLanded] = useState<number | string>()
  // An image that comes back was unmounted in between: it loads and fades again.
  const [shown, setShown] = useState(key)
  if (shown !== key) {
    setShown(key)
    setLoaded(undefined)
    setLanded(undefined)
  }
  const phase = imagePhase(key, loaded, landed)
  return (
    <View style={[{ aspectRatio: imageRatio(width, height), borderRadius: 12, overflow: 'hidden' }, style]}>
      {phase !== 'landed' && (
        <Placeholder style={[StyleSheet.absoluteFill, { borderRadius: 0 }]} waiting={phase === 'waiting'} />
      )}
      {source != null && (
        // A key per image: a recycled row fades its next image in from nothing.
        <Fading
          image={image}
          key={key}
          onLanded={() => setLanded(key)}
          onLoaded={() => setLoaded(key)}
          source={source}
        />
      )}
    </View>
  )
}
