import { useState } from 'react'
import { Platform, View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { m } from '../../../paraglide/messages'
import type { MediaFile } from '../../files'
import { VideoPoster } from '../../image/VideoPoster'
import { useVideoState } from '../../useVideoState'
import { CenterIcon } from './CenterIcon'
import { PageNotice, type Notice } from './PageNotice'
import { Photo } from './Photo'
import type { Size } from './zoom'
import { ZoomView } from './ZoomView'

/**
 * The largest original that is shown, in pixels. iOS decodes it whole, at 4 bytes a pixel, and is ended for too much
 * memory; Android before 10 throws for a bitmap over 100 MB; later ones scale it down themselves.
 */
const MOST_PIXELS = Platform.select({
  android: Number(Platform.Version) < 29 ? 25_000_000 : Infinity,
  default: 100_000_000,
})

const NOTICE: Record<'preparing' | 'unavailable', () => Notice> = {
  preparing: () => ({ hint: m.media_preparingHint(), icon: 'hourglass', title: m.media_preparing() }),
  unavailable: () => ({ hint: m.media_unavailableHint(), icon: 'image-off', title: m.media_unavailable() }),
}

type Props = {
  box: Size
  drag: SharedValue<number>
  file: MediaFile
  onDismiss: () => void
  onFocus?: () => void
  onTap: () => void
  onZoomed: (zoomed: boolean) => void
  zoomed: boolean
}

export function MediaPage({ box, drag, file, onDismiss, onFocus, onTap, onZoomed, zoomed }: Props) {
  const state = useVideoState(file)
  const [loadedAspect, setLoadedAspect] = useState<number>()
  const [enlarged, setEnlarged] = useState(false)
  const [failed, setFailed] = useState({ large: false, small: false })
  const { guid } = file
  const aspect = file.aspect ?? loadedAspect

  const notice = guid == null || state === 'media' ? undefined : NOTICE[state]()

  const label = () => {
    if (notice != null) return `${notice.title}. ${notice.hint}`
    if (guid != null) return m.media_video()
    return failed.large && failed.small ? m.media_photoFailed() : m.media_photo()
  }

  const content = () => {
    if (guid == null) {
      return (
        <Photo
          aspect={aspect}
          box={box}
          onAspect={setLoadedAspect}
          onTried={(size, missed) => setFailed((before) => ({ ...before, [size]: missed }))}
          // Without a stored size it stays at the 1024.
          original={zoomed && enlarged && file.pixels != null && file.pixels <= MOST_PIXELS}
          path={file.path}
        />
      )
    }
    if (notice != null) return <PageNotice {...notice} />
    return <VideoPoster fit="contain" guid={guid} missing={<CenterIcon name="play" />} onAspect={setLoadedAspect} />
  }

  return (
    <View
      // The notice's text too: left to name itself, it would read out its icon, which is text on Android.
      accessibilityLabel={label()}
      accessibilityRole={notice == null ? 'image' : 'text'}
      accessible
      onFocus={onFocus}
      testID={`page-${file.id}`}
    >
      <ZoomView
        aspect={aspect}
        box={box}
        drag={drag}
        onDismiss={onDismiss}
        onEnlarged={() => setEnlarged(true)}
        onTap={onTap}
        onZoomed={(next) => {
          if (!next) setEnlarged(false)
          onZoomed(next)
        }}
        zoomable={notice == null}
        zoomed={zoomed}
      >
        {content()}
      </ZoomView>
    </View>
  )
}
