import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useReducedMotion } from '../../loading/reducedMotion'
import { useMedia } from '../../media/access'
import { MediaImage } from '../../media/image/MediaImage'
import { m } from '../../paraglide/messages'
import { PressableButton } from '../../ui/press/PressableButton'
import { ON_PHOTO } from '../../ui/press/usePressEffect'
import { drawingOf, spaceOf, type LineInput, type Size } from '../drawing/draw'
import { TopoDrawing } from '../drawing/TopoDrawing'
import { PhotoGround } from './PhotoGround'
import { usePhotoLoad } from './usePhotoLoad'

type Props = {
  lines: LineInput[]
  /** The line of the route whose page this is. */
  marked?: number
  /** Without it the picture stands still in a row of a list, which says what it shows. */
  onOpen?: () => void
  topo: { height: number | undefined; path: string; width: number | undefined }
}

/** An upright photo stays this high, so that it does not fill the page. As on the web. */
const MAX_HEIGHT = 352
/** In a row. A 4:3 photo then fills the row on most phones, and most of it shows in a sheet at half height. */
const ROW_HEIGHT = 264
/** The words on the photo grow no further, or they would cover it and each other. */
const GROWS = 1.5
const PIXELS = 1024

/** A topo on a page: its photo with one line marked. A press leads to the viewer. Keyed by the photo's path. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function TopoPicture({ lines, marked, onOpen, topo }: Props) {
  const { online } = useMedia()
  const still = useReducedMotion()
  const [box, setBox] = useState<Size>()
  const { arrived, aspect: told, missing, onFailed, onLoaded, seen, source } = usePhotoLoad(topo.path, PIXELS)
  // The next route is often on the same photo, and it stays as it is then.
  const fade = still || seen ? 0 : 300
  const space = spaceOf(topo, told)
  const aspect = space == null ? 4 / 3 : space.width / space.height
  const highest = onOpen ? MAX_HEIGHT : ROW_HEIGHT
  return (
    <PressableButton
      accessibilityLabel={missing ? `${m.routes_openTopo()}, ${missingWords(online)}` : m.routes_openTopo()}
      accessibilityRole="button"
      accessible={onOpen != null}
      dim={0.7}
      disabled={onOpen == null}
      focusable={onOpen != null}
      onLayout={({ nativeEvent: { layout } }) => setBox({ height: layout.height, width: layout.width })}
      onPress={onOpen}
      ripple={ON_PHOTO}
      style={[
        styles.picture,
        { aspectRatio: aspect, maxHeight: highest, maxWidth: highest * aspect },
        !onOpen && styles.row,
      ]}
      testID="topoPicture"
    >
      <PhotoGround arrived={arrived} fade={fade} missing={missing} />
      {box != null && (
        <TopoDrawing box={box} drawing={space && drawingOf(lines, space, box)} marked={marked}>
          <MediaImage
            fit="cover"
            onFailed={onFailed}
            onLoaded={onLoaded}
            source={source}
            style={StyleSheet.absoluteFill}
            transition={fade}
          />
        </TopoDrawing>
      )}
      {missing && (
        <View style={[styles.label, styles.missing]}>
          <Icon color="#fff" name={online ? 'image-off' : 'cloud-off'} size={14} />
          <Text maxFontSizeMultiplier={GROWS} style={styles.words}>
            {missingWords(online)}
          </Text>
        </View>
      )}
      {onOpen && (
        <View style={[styles.label, styles.open]}>
          <Icon color="#fff" name="maximize" size={16} />
        </View>
      )}
    </PressableButton>
  )
}

const missingWords = (online: boolean) => (online ? m.topos_photoMissing() : m.topos_photoOffline())

const styles = StyleSheet.create({
  // On a photo, whatever the appearance.
  label: {
    alignItems: 'center',
    backgroundColor: '#000000b3',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    position: 'absolute',
  },
  missing: { left: 8, maxWidth: '90%', top: 8 },
  open: {
    borderRadius: 16,
    bottom: 8,
    height: 32,
    justifyContent: 'center',
    paddingHorizontal: 0,
    right: 8,
    width: 32,
  },
  picture: { alignSelf: 'center', borderRadius: 12, overflow: 'hidden', width: '100%' },
  row: { alignSelf: 'flex-start', borderRadius: 8 },
  words: { color: '#fff', flexShrink: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
})
