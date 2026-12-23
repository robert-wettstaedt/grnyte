import { useState } from 'react'
import { ActivityIndicator, Platform, StyleSheet } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useMedia } from '../../access'
import { MediaImage } from '../../image/MediaImage'
import { CenterIcon } from './CenterIcon'
import { fitted, largest, type Size } from './zoom'

/** The strip's 256 is there at once, the 1024 fades in over it, and the original only while it is zoomed in. */
export function Photo({
  aspect,
  box,
  onAspect,
  onTried,
  original,
  path,
}: {
  aspect: number | undefined
  box: Size
  onAspect: (aspect: number) => void
  onTried: (size: 'large' | 'small', missed: boolean) => void
  original: boolean
  path: string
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
        missing={<CenterIcon name={online ? 'image-off' : 'cloud-off'} />}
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
        transition={300}
      />
      {original && (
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
      {loading && (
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
