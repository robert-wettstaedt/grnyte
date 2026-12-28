import { useLayoutEffect, useState } from 'react'
import { Image, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useMedia } from '../../../media/access'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import { load } from './pictures'
import { snapshot } from './snapshot'

type Props = Parameters<typeof snapshot>[0] & {
  /** What the picture is kept under. As the `key` too, so that other options start anew. */
  name: string
}

/** The still picture of the map, or nothing until there is one. */
export function Picture({ dark, height, lat, long, name, width, zoom }: Props) {
  // A new connection asks again for a picture that did not come.
  const { attempt } = useMedia()
  const [picture, setPicture] = useState<{ fresh: boolean; uri: string }>()

  // Before the screen is drawn, so that a kept picture shows with the entry.
  useLayoutEffect(() => {
    load(
      name,
      () => snapshot({ dark, height, lat, long, width, zoom }),
      (uri, fresh) => setPicture({ fresh, uri }),
    )
  }, [attempt, dark, height, lat, long, name, width, zoom])

  if (picture == null) return null
  return (
    <Animated.View entering={picture.fresh ? SWAP.entering : undefined} style={StyleSheet.absoluteFill}>
      {/* Android fades an image in by itself. */}
      <Image fadeDuration={0} source={{ uri: picture.uri }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  )
}
