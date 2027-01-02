import type { VideoPlayer } from 'expo-video'
import { useEffect, useEffectEvent, useState } from 'react'
import { View } from 'react-native'
import type { SharedValue } from 'react-native-reanimated'
import { m } from '../../../paraglide/messages'
import type { MediaFile } from '../../files'
import { VideoPoster } from '../../image/VideoPoster'
import { useVideoState } from '../../useVideoState'
import { VideoFrame } from '../video/VideoFrame'
import { CenterIcon } from './CenterIcon'
import { PageNotice, type Notice } from './PageNotice'
import { Photo } from './Photo'
import type { Size } from './zoom'
import { ZoomView, type Pages } from './ZoomView'

const NOTICE: Record<'failed' | 'preparing' | 'unavailable', () => Notice> = {
  failed: () => ({ hint: m.media_playFailedHint(), icon: 'image-off', title: m.media_unavailable() }),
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
  pages?: Pages
  /** Set while this video is the one that plays. */
  player?: VideoPlayer
  playFailed?: boolean
  zoomed: boolean
}

export function MediaPage({
  box,
  drag,
  file,
  onDismiss,
  onFocus,
  onTap,
  onZoomed,
  pages,
  player,
  playFailed,
  zoomed,
}: Props) {
  const state = useVideoState(file)
  const [loadedAspect, setLoadedAspect] = useState<number>()
  const [enlarged, setEnlarged] = useState(false)
  const [failed, setFailed] = useState({ large: false, small: false })
  const { guid } = file
  const aspect = file.aspect ?? loadedAspect

  const shows = state === 'media' && playFailed ? 'failed' : state
  const notice = guid == null || shows === 'media' ? undefined : NOTICE[shows]()
  const noticed = notice != null
  const fit = useEffectEvent(() => onZoomed(false))
  // A video that fails while enlarged: its notice cannot be zoomed out of.
  useEffect(() => {
    if (noticed) fit()
  }, [noticed])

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
          original={zoomed && enlarged}
          path={file.path}
          pixels={file.pixels}
        />
      )
    }
    if (notice != null) return <PageNotice {...notice} />
    return (
      <>
        <VideoPoster
          fit="contain"
          guid={guid}
          missing={player == null && <CenterIcon name="play" />}
          onAspect={setLoadedAspect}
        />
        {player != null && <VideoFrame player={player} />}
      </>
    )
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
        key={`${noticed}`}
        onDismiss={onDismiss}
        onEnlarged={() => setEnlarged(true)}
        onTap={onTap}
        onZoomed={(next) => {
          if (!next) setEnlarged(false)
          onZoomed(next)
        }}
        pages={pages}
        zoomable={notice == null}
        zoomed={zoomed}
      >
        {content()}
      </ZoomView>
    </View>
  )
}
