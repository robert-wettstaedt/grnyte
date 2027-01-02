import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { useMedia } from '../../../../media/access'
import { MediaImage } from '../../../../media/image/MediaImage'
import type { Point, Size } from '../../../../media/viewer/page/zoom'
import { LARGER, LENS, lensAt } from './lens'

/** What it shows: the place in the photo that its middle is on, with the finger beside it. */
interface Magnified {
  /** From the middle of the room, in dp. */
  finger: Point
  /** As shares of the photo. */
  focus: Point
  /** How much larger than at fit the photo is seen. */
  scale: number
}

type Props = {
  at: Magnified | undefined
  /** The photo at fit. */
  drawn: Size
  path: string
  room: Size
}

/** The photo around the place where a point lands, which the finger hides. Nothing for a screen reader. */
export function Magnifier({ at, drawn, path, room }: Props) {
  const { photo } = useMedia()
  const still = useReducedMotion()
  // It fades where it last was.
  const [last, setLast] = useState(at)
  if (at != null && at !== last) setLast(at)
  const shown = at ?? last
  const size = { height: drawn.height * LARGER, width: drawn.width * LARGER }
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.lens,
        shown && lensAt(shown.finger, room),
        {
          opacity: at == null ? 0 : 1,
          transitionDuration: at == null && !still ? 80 : 0,
          transitionProperty: 'opacity',
        },
      ]}
    >
      {/* Always there, so that the photo is as well when the first finger comes. The small one is what a phone offline may have. */}
      {SIZES.map((pixels) => (
        <MediaImage
          fit="cover"
          key={pixels}
          source={photo(path, pixels)}
          style={{
            ...size,
            position: 'absolute',
            transform: shown && [
              { translateX: LENS / 2 - EDGE - shown.focus.x * size.width * shown.scale },
              { translateY: LENS / 2 - EDGE - shown.focus.y * size.height * shown.scale },
              { scale: shown.scale },
            ],
            transformOrigin: 'top left',
          }}
        />
      ))}
      <View style={styles.cross} />
    </Animated.View>
  )
}

const EDGE = 2
const SIZES = [256, 1024] as const
const CROSS = 12

const styles = StyleSheet.create({
  // On a photo: white with a dark line around it reads on any rock.
  cross: {
    borderColor: '#fff',
    borderRadius: CROSS / 2,
    borderWidth: 2,
    height: CROSS,
    left: LENS / 2 - EDGE - CROSS / 2,
    outlineColor: '#0009',
    outlineWidth: 1,
    position: 'absolute',
    top: LENS / 2 - EDGE - CROSS / 2,
    width: CROSS,
  },
  lens: {
    backgroundColor: '#000',
    borderColor: '#fff',
    borderRadius: LENS / 2,
    borderWidth: EDGE,
    height: LENS,
    overflow: 'hidden',
    position: 'absolute',
    width: LENS,
  },
})
