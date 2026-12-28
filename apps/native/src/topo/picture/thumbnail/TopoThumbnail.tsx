import { canEditPoints } from '@grnyte/shared/topo/path'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { ShownContext } from '../../../loading/screen/LoadingScreen'
import { useMedia } from '../../../media/access'
import { MediaImage } from '../../../media/image/MediaImage'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import { drawingOf, spaceOf, type LineInput } from '../../drawing/draw'
import { TopoDrawing } from '../../drawing/TopoDrawing'
import { PhotoGround } from '../PhotoGround'
import { usePhotoLoad } from '../usePhotoLoad'
import { cutOf } from './cut'

type Props = {
  /** The route's: the photo is cut out around it. Without one the middle of the photo shows. */
  line?: LineInput
  /** What stands in place of a photo that did not load, as large as the thumbnail. */
  missing: ReactNode
  size: number
  topo: { height: number | undefined; path: string; width: number | undefined }
}

const FADE = 200
/** Of a stroke's width in the viewer, which would cover the rock at this size. */
const THIN = 0.6
const quiet = () => undefined

/** A topo as the small picture at the start of a row. A screen reader does not hear it: the row says what it is. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function TopoThumbnail({ line, missing, size, topo }: Props) {
  const { photo } = useMedia()
  const { arrived, aspect, missing: gone, onFailed, onLoaded } = usePhotoLoad(topo.path)
  const space = spaceOf(topo, aspect)
  // An old line in pixels has its place only on a photo of a stored size that fits it.
  const drawn = line != null && canEditPoints(line.points, topo.width, topo.height) ? line : undefined
  // Until the photo tells its shape it fills the tile, unseen.
  const tile = { box: { height: size, width: size }, left: 0, top: 0 }
  const { box, left, top } = space == null ? tile : cutOf(space, drawn?.points ?? [], size)
  const drawing = space && drawn && drawingOf([drawn], space, box)
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ borderRadius: size / 4, height: size, overflow: 'hidden', width: size }}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          // Back at once for another try.
          { opacity: gone ? 0 : 1, transitionDuration: gone ? FADE : 0, transitionProperty: 'opacity' },
        ]}
      >
        {/* The row's words are there: nobody has to hear that its picture loads. */}
        <ShownContext value={quiet}>
          <PhotoGround arrived={arrived || gone} fade={FADE} key={topo.path} missing={false} />
        </ShownContext>
      </Animated.View>
      {gone && <Animated.View entering={SWAP.entering}>{missing}</Animated.View>}
      <Animated.View
        // Another topo's photo starts unseen again, at once.
        key={topo.path}
        style={{
          left,
          opacity: arrived ? 1 : 0,
          position: 'absolute',
          top,
          transitionDuration: FADE,
          transitionProperty: 'opacity',
        }}
      >
        <TopoDrawing box={box} drawing={drawing && { ...drawing, dp: drawing.dp * THIN }}>
          <MediaImage
            fit="cover"
            onFailed={onFailed}
            onLoaded={onLoaded}
            source={photo(topo.path, 256)}
            style={StyleSheet.absoluteFill}
          />
        </TopoDrawing>
      </Animated.View>
    </View>
  )
}
