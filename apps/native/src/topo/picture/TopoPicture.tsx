import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useReducedMotion } from '../../loading/reducedMotion'
import { useMedia } from '../../media/access'
import { MediaImage } from '../../media/image/MediaImage'
import { m } from '../../paraglide/messages'
import { drawingOf, spaceOf, type LineInput, type Size } from '../drawing/draw'
import { TopoDrawing } from '../drawing/TopoDrawing'
import { PhotoGround } from './PhotoGround'

type Props = {
  lines: LineInput[]
  /** The line of the route whose page this is. */
  marked: number | undefined
  onOpen: () => void
  topo: { height: number | undefined; path: string; width: number | undefined }
}

/** An upright photo stays this high, so that it does not fill the page. As on the web. */
const MAX_HEIGHT = 352
/** The words on the photo grow no further, or they would cover it and each other. */
const GROWS = 1.5

/** The shape of each photo that was here: the next route is often on the same one, and it stays as it is then. */
const SEEN = new Map<string, number>()

/** A topo on a page: its photo with one line marked. A press leads to the viewer. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function TopoPicture({ lines, marked, onOpen, topo }: Props) {
  const { attempt, online, photo } = useMedia()
  const still = useReducedMotion()
  const [seen] = useState(() => {
    const aspect = SEEN.get(topo.path)
    return aspect == null ? undefined : { aspect, path: topo.path }
  })
  const fade = still || seen?.path === topo.path ? 0 : 300
  const [box, setBox] = useState<Size>()
  /** The shape the photo told when it loaded: another photo's says nothing about this one. */
  const [loaded, setLoaded] = useState(seen)
  /** The try that failed: with a new session or connection `MediaImage` tries again. */
  const [failed, setFailed] = useState<string>()
  const tried = `${attempt} ${topo.path}`
  const arrived = loaded?.path === topo.path
  const missing = failed === tried
  const space = spaceOf(topo, arrived ? loaded.aspect : undefined)
  const aspect = space == null ? 4 / 3 : space.width / space.height
  return (
    <Pressable
      accessibilityLabel={missing ? `${m.routes_openTopo()}, ${missingWords(online)}` : m.routes_openTopo()}
      accessibilityRole="button"
      android_ripple={{ color: '#ffffff40', foreground: true }}
      onLayout={({ nativeEvent: { layout } }) => setBox({ height: layout.height, width: layout.width })}
      onPress={onOpen}
      style={({ pressed }) => [
        styles.picture,
        { aspectRatio: aspect, maxHeight: MAX_HEIGHT, maxWidth: MAX_HEIGHT * aspect },
        pressed && process.env.EXPO_OS === 'ios' && { opacity: 0.7 },
      ]}
      testID="topoPicture"
    >
      <PhotoGround arrived={arrived} fade={fade} key={topo.path} missing={missing} />
      {box != null && (
        <TopoDrawing box={box} drawing={space && drawingOf(lines, space, box)} marked={marked}>
          <MediaImage
            fit="cover"
            // Another topo's photo would stay under these lines until its own arrives.
            key={topo.path}
            onFailed={() => setFailed(tried)}
            onLoaded={(told) => {
              SEEN.set(topo.path, told)
              setLoaded({ aspect: told, path: topo.path })
              setFailed(undefined)
            }}
            source={photo(topo.path, 1024)}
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
      <View style={[styles.label, styles.open]}>
        <Icon color="#fff" name="maximize" size={16} />
      </View>
    </Pressable>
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
  words: { color: '#fff', flexShrink: 1, fontSize: 13, fontWeight: '600', lineHeight: 18 },
})
