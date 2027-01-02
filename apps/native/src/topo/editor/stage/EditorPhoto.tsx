import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { useMedia } from '../../../media/access'
import { Photo } from '../../../media/viewer/page/Photo'
import { fitted, type Size } from '../../../media/viewer/page/zoom'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { PhotoGround } from '../../picture/PhotoGround'
import { missingWords } from '../../picture/usePhotoLoad'

type Props = {
  /** Of the photo. 4:3 until it is known. */
  aspect: number | undefined
  box: Size
  /** Whether there is a photo to draw on. */
  onArrived: (arrived: boolean) => void
  /** The shape that the photo tells as it loads. */
  onAspect: (aspect: number) => void
  original: boolean
  /** Nothing while it is read. */
  path: string | undefined
  pixels: number | undefined
}

/** The photo that is drawn on: grey until it is there, and the reason when it does not come. Keyed by its path. */
export function EditorPhoto({ aspect = 4 / 3, box, onArrived, onAspect, original, path, pixels }: Props) {
  const { online } = useMedia()
  const still = useReducedMotion()
  const [tried, setTried] = useState<Partial<Record<'large' | 'small', boolean>>>({})
  const arrived = tried.large === true || tried.small === true
  const missing = tried.large === false && tried.small === false
  const fade = still ? 0 : 300
  const size = fitted(box, aspect)
  useEffect(() => onArrived(arrived), [arrived, onArrived])
  return (
    <>
      <View style={[styles.ground, size, { left: (box.width - size.width) / 2, top: (box.height - size.height) / 2 }]}>
        <PhotoGround arrived={arrived} fade={fade} missing={missing} />
        {missing && (
          <View accessibilityLiveRegion="polite" accessible style={styles.missing}>
            <Icon color="#fff" name={online ? 'image-off' : 'cloud-off'} size={28} />
            <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.words}>
              {missingWords(online)}
            </Text>
          </View>
        )}
      </View>
      {path != null && (
        <Photo
          aspect={aspect}
          box={box}
          fade={fade}
          onAspect={onAspect}
          onTried={(size, missed) => setTried((now) => ({ ...now, [size]: !missed }))}
          original={original}
          path={path}
          pixels={pixels}
          plain
        />
      )}
    </>
  )
}

const styles = StyleSheet.create({
  ground: { position: 'absolute' },
  missing: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    backgroundColor: '#1c1c1e',
    gap: 8,
    justifyContent: 'center',
    padding: 16,
  },
  words: { color: '#fff', fontSize: 15, fontWeight: '600', textAlign: 'center' },
})
