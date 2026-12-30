import { useState } from 'react'
import { StyleSheet } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { PressableButton } from '../../ui/press/PressableButton'
import { ON_PHOTO } from '../../ui/press/usePressEffect'
import { useMedia } from '../access'
import type { MediaFile } from '../files'
import { MediaImage } from '../image/MediaImage'
import { VideoPoster } from '../image/VideoPoster'
import { useVideoState } from '../useVideoState'
import { STRIP } from './measures'
import { TileNotice } from './TileNotice'
import { UploaderBadge } from './UploaderBadge'

type Props = {
  /** Leaves the words out of a video's state, for a tile too short for two lines. */
  compact?: boolean
  file: MediaFile
  height: number
  /** Cuts a narrow picture to this width, so that a finger still hits it. */
  minWidth?: number
  onPress: () => void
  /** Leaves out who made it, where the place around it says so. */
  uncredited?: boolean
}

const LABEL = {
  media: m.common_playVideo,
  preparing: m.media_videoPreparing,
  unavailable: m.media_videoUnavailable,
}

/** A photo or a video at a given height, as wide as its shape asks for. */
export function MediaTile({ compact = false, file, height, minWidth, onPress, uncredited = false }: Props) {
  const colors = useTheme()
  const { online, photo } = useMedia()
  const state = useVideoState(file)
  const [posterAspect, setPosterAspect] = useState<number>()
  const [failed, setFailed] = useState(false)
  const { guid } = file
  const aspect = guid == null ? (file.aspect ?? 1) : (posterAspect ?? 16 / 9)

  const shows = guid == null ? !failed : posterAspect != null

  const picture = () => {
    if (guid == null) {
      const icon = online ? 'image-off' : 'cloud-off'
      return (
        <MediaImage
          fit="cover"
          missing={<TileNotice icon={icon} />}
          onFailed={() => setFailed(true)}
          onLoaded={() => setFailed(false)}
          source={photo(file.path, 256)}
          style={StyleSheet.absoluteFill}
        />
      )
    }
    if (state === 'preparing') return <TileNotice icon="hourglass" text={compact ? undefined : m.media_preparing()} />
    if (state === 'unavailable') {
      return <TileNotice icon="image-off" text={compact ? undefined : m.media_unavailable()} />
    }
    return (
      <VideoPoster fit="cover" guid={guid} missing={<TileNotice icon="play" />} onAspect={setPosterAspect} preview />
    )
  }

  return (
    <PressableButton
      accessibilityLabel={guid != null ? LABEL[state]() : failed ? m.media_photoFailed() : m.media_openImage()}
      accessibilityRole="button"
      dim={0.7}
      onPress={onPress}
      ripple={shows ? ON_PHOTO : undefined}
      style={[
        styles.tile,
        { aspectRatio: aspect, backgroundColor: colors.fill, height, minWidth },
        // Or the shape would make a widened tile taller instead of cutting its picture.
        minWidth != null && { maxHeight: height },
      ]}
      testID={`media-${file.id}`}
    >
      {picture()}
      {!uncredited && file.ofAscent && file.uploader != null && <UploaderBadge name={file.uploader} />}
    </PressableButton>
  )
}

const styles = StyleSheet.create({
  tile: { borderRadius: STRIP.radius, overflow: 'hidden' },
})
