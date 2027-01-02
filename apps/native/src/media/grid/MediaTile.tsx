import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Placeholder } from '../../loading/Placeholder'
import { quiet, ShownContext } from '../../loading/screen/LoadingScreen'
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
  /** Fills the view around it: the picture is cut to that, and loaded large over the small one, as the viewer does. */
  fill?: boolean
  height: number
  /** Cuts a narrow picture to this width, so that a finger still hits it. */
  minWidth?: number
  /** It got the focus of a keyboard. */
  onFocus?: () => void
  onPress: () => void
  /** Without round corners, for a tile that runs to the edge of what it is in. */
  square?: boolean
  /** Leaves out who made it, where the place around it says so. */
  uncredited?: boolean
}

const LABEL = {
  media: m.common_playVideo,
  preparing: m.media_videoPreparing,
  unavailable: m.media_videoUnavailable,
}

/** A photo or a video at a given height, as wide as its shape asks for, or filling the view around it (`fill`). */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function MediaTile({
  compact = false,
  file,
  fill = false,
  height,
  minWidth,
  onFocus,
  onPress,
  square = false,
  uncredited = false,
}: Props) {
  const colors = useTheme()
  const { online, photo } = useMedia()
  const state = useVideoState(file)
  const [posterAspect, setPosterAspect] = useState<number>()
  const [failed, setFailed] = useState(false)
  const { guid } = file
  const aspect = guid == null ? (file.aspect ?? 1) : (posterAspect ?? 16 / 9)

  // The large one can be there while the small one failed.
  const [large, setLarge] = useState(false)
  const broken = failed && !large
  const [small, setSmall] = useState(false)
  // A photo on its way pulses over the card, as every loading image does.
  const waiting = guid == null && !small && !large && !broken
  const shows = guid == null ? !broken : posterAspect != null

  const picture = () => {
    if (guid == null) {
      const icon = online ? 'image-off' : 'cloud-off'
      return (
        <>
          {waiting && (
            <ShownContext value={quiet}>
              <Placeholder atOnce style={[StyleSheet.absoluteFill, styles.square]} />
            </ShownContext>
          )}
          <MediaImage
            fit="cover"
            missing={<TileNotice icon={icon} text={compact ? undefined : m.media_photoNotLoaded()} />}
            onFailed={() => setFailed(true)}
            onLoaded={() => {
              setFailed(false)
              setSmall(true)
            }}
            source={photo(file.path, 256)}
            style={StyleSheet.absoluteFill}
          />
          {/* Only the small one says that a photo failed: it is the one that is there offline. */}
          {fill && (
            <MediaImage
              fit="cover"
              onLoaded={() => setLarge(true)}
              source={photo(file.path, 1024)}
              style={StyleSheet.absoluteFill}
            />
          )}
        </>
      )
    }
    if (state === 'preparing') return <TileNotice icon="hourglass" text={compact ? undefined : m.media_preparing()} />
    if (state === 'unavailable') {
      return <TileNotice icon="image-off" text={compact ? undefined : m.media_unavailable()} />
    }
    const poster = (
      <VideoPoster fit="cover" guid={guid} missing={<TileNotice icon="play" />} onAspect={setPosterAspect} preview />
    )
    if (!fill) return poster
    // The preview's bars are cut only in a box of the poster's shape (`VideoPoster`). The layout makes it cover the
    // tile at any width, since a width set from here would be a frame late while the tile moves.
    const box =
      posterAspect == null
        ? StyleSheet.absoluteFill
        : [styles.box, { aspectRatio: posterAspect, width: height * posterAspect }]
    return (
      <View style={styles.cover}>
        <View style={box}>{poster}</View>
      </View>
    )
  }

  return (
    <PressableButton
      accessibilityLabel={guid != null ? LABEL[state]() : broken ? m.media_photoFailed() : m.media_openImage()}
      accessibilityRole="button"
      dim={0.7}
      onFocus={onFocus}
      onPress={onPress}
      ripple={shows ? ON_PHOTO : undefined}
      style={[
        styles.tile,
        square && styles.square,
        !waiting && { backgroundColor: colors.fill },
        fill ? StyleSheet.absoluteFill : { aspectRatio: aspect, height, minWidth },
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
  box: { flexShrink: 0, minWidth: '100%' },
  cover: { alignItems: 'center', flexDirection: 'row', inset: 0, justifyContent: 'center', position: 'absolute' },
  square: { borderRadius: 0 },
  tile: { borderRadius: STRIP.radius, overflow: 'hidden' },
})
