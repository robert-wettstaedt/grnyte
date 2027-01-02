import { useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useMedia } from '../../access'
import { MediaImage } from '../../image/MediaImage'
import { CenterIcon } from './CenterIcon'
import { fitted, largest, type Size } from './zoom'

/**
 * The largest original that is shown, in pixels. iOS decodes it whole, at 4 bytes a pixel, and is ended for too much
 * memory; Android before 10 throws for a bitmap over 100 MB; later ones scale it down themselves.
 */
const MOST_PIXELS = Platform.select({
  android: Number(Platform.Version) < 29 ? 25_000_000 : Infinity,
  default: 100_000_000,
})

/** The strip's 256 is there at once, the 1024 fades in over it, and the original only while it is zoomed in. */
export function Photo({
  aspect,
  box,
  fade = 300,
  onAspect,
  onTried,
  original,
  path,
  pixels,
  plain = false,
}: {
  aspect: number | undefined
  box: Size
  /** How long the 1024 takes to fade in, in ms. */
  fade?: number
  onAspect: (aspect: number) => void
  onTried: (size: 'large' | 'small', missed: boolean) => void
  /** Asked for: while it is zoomed in. Without a stored size it stays at the 1024. */
  original: boolean
  path: string
  /** Of the original. */
  pixels: number | undefined
  /** Neither spinner nor icon: what is around it says that it loads or is missing. */
  plain?: boolean
}) {
  const { online, photo } = useMedia()
  const [loading, setLoading] = useState(true)
  // Android draws no bitmap above a limit, so there it is decoded for a layout as large as the zoom goes, scaled
  // down. iOS decodes it whole: scaled down it comes out soft.
  const times = Platform.OS === 'android' ? largest(box, fitted(box, aspect)) : 1
  return (
    <>
      <MediaImage
        fit="contain"
        missing={plain ? undefined : <CenterIcon name={online ? 'image-off' : 'cloud-off'} />}
        onFailed={() => onTried('small', true)}
        onLoaded={() => onTried('small', false)}
        source={photo(path, 256)}
        style={StyleSheet.absoluteFill}
      />
      <MediaImage
        fit="contain"
        onFailed={() => {
          setLoading(false)
          onTried('large', true)
        }}
        onLoaded={(loaded) => {
          setLoading(false)
          onTried('large', false)
          onAspect(loaded)
        }}
        source={photo(path, 1024)}
        style={StyleSheet.absoluteFill}
        transition={fade}
      />
      {original && pixels != null && pixels <= MOST_PIXELS && (
        <MediaImage
          fit="contain"
          original
          source={photo(path)}
          style={{
            height: box.height * times,
            left: 0,
            position: 'absolute',
            top: 0,
            transform: [{ scale: 1 / times }],
            transformOrigin: 'top left',
            width: box.width * times,
          }}
        />
      )}
      {loading && !plain && (
        <ActivityIndicator
          accessibilityLabel={m.media_loading()}
          color="#fff"
          pointerEvents="none"
          size="large"
          style={StyleSheet.absoluteFill}
        />
      )}
    </>
  )
}
