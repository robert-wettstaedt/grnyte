import en from '@grnyte/shared/messages/en'
import { useState } from 'react'
import { Pressable, StyleSheet } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { useMedia } from '../access'
import type { MediaFile } from '../files'
import { MediaImage } from '../image/MediaImage'
import { VideoPoster } from '../image/VideoPoster'
import { useVideoState } from '../useVideoState'
import { TileNotice } from './TileNotice'
import { UploaderBadge } from './UploaderBadge'

type Props = {
  /** Leaves the words out of a video's state, for a tile too short for two lines. */
  compact?: boolean
  file: MediaFile
  height: number
  onPress: () => void
}

const LABEL = {
  media: en.common_playVideo,
  preparing: en.media_videoPreparing,
  unavailable: en.media_videoUnavailable,
}

/** A photo or a video at a given height, as wide as its shape asks for. */
export function MediaTile({ compact = false, file, height, onPress }: Props) {
  const colors = useTheme()
  const { online, photo } = useMedia()
  const state = useVideoState(file)
  const [posterAspect, setPosterAspect] = useState<number>()
  const [failed, setFailed] = useState(false)
  const { guid } = file
  const aspect = guid == null ? (file.aspect ?? 1) : (posterAspect ?? 16 / 9)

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
    if (state === 'preparing') return <TileNotice icon="hourglass" text={compact ? undefined : en.media_preparing} />
    if (state === 'unavailable') {
      return <TileNotice icon="image-off" text={compact ? undefined : en.media_unavailable} />
    }
    return (
      <VideoPoster fit="cover" guid={guid} missing={<TileNotice icon="play" />} onAspect={setPosterAspect} preview />
    )
  }

  return (
    <Pressable
      accessibilityLabel={guid != null ? LABEL[state] : failed ? en.media_photoFailed : en.media_openImage}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { aspectRatio: aspect, backgroundColor: colors.surface, height, opacity: pressed ? 0.7 : 1 },
      ]}
      testID={`media-${file.id}`}
    >
      {picture()}
      {file.ofAscent && file.uploader != null && <UploaderBadge name={file.uploader} />}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  tile: { borderRadius: 8, overflow: 'hidden' },
})
