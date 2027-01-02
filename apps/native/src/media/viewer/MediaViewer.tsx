import { sourceHost } from '@grnyte/shared/media/videos'
import { useEffect, useReducer, useState, type ReactNode } from 'react'
import { StatusBar, StyleSheet } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import type { MediaFile } from '../files'
import { useVideoState } from '../useVideoState'
import { SourcePreview } from './bar/SourcePreview'
import type { Mode } from './controls/controls'
import { useControls } from './controls/useControls'
import type { Size } from './page/zoom'
import { PageList } from './PageList'
import { indexOf } from './pages'
import { VideoSession, type Telling, type Told } from './video/VideoSession'

type Props = {
  /** The system's bar for the file on screen, and whether its contents show. */
  bar?: (file: MediaFile | undefined, shown: boolean) => ReactNode
  files: MediaFile[]
  onClose: () => void
  /** The id of the file it opens on. */
  start: string
}

const telling = (before: Told | undefined, { gone, ...next }: Telling): Told | undefined => {
  const same = before?.id === next.id ? before : undefined
  if (gone) return same ? undefined : before
  const told = { failed: false, room: 0, ...same, ...next }
  const news = !same || told.failed !== same.failed || told.player !== same.player || told.room !== same.room
  return news ? told : same
}

/** Photos and videos full screen: sideways for the next, down or up to close, a tap for the controls. */
export function MediaViewer({ bar, files, onClose, start }: Props) {
  const [box, setBox] = useState<Size>()
  const [current, setCurrent] = useState({ id: start, index: 0 })
  const { controls, shown: controlsShown } = useControls()
  const [told, tell] = useReducer(telling, undefined)
  const [dragged, setDragged] = useState(false)
  const drag = useSharedValue(0)
  const faded = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, Math.abs(drag.get()) / 400) }))
  // The bar and the glass cannot follow the drag, so they fade out while it lasts.
  useAnimatedReaction(
    () => drag.get() !== 0,
    (now, before) => {
      if (now !== (before ?? false)) scheduleOnRN(setDragged, now)
    },
  )
  const ids = files.map(({ id }) => id)
  const index = indexOf(ids, current)
  const file = files[index]
  const host = sourceHost(file?.source)
  const playable = useVideoState(file ?? {}, false) === 'media' && file?.guid != null
  const video = told?.id === file?.id ? told : undefined
  const mode = ((): Mode => {
    if (file == null) return 'pinned'
    if (file.guid == null) return 'manual'
    return playable && !video?.failed ? 'timed' : 'pinned'
  })()
  useEffect(() => controls.reset(mode), [controls, file?.id, mode])
  const shown = controlsShown && !dragged

  return (
    <GestureHandlerRootView
      accessibilityViewIsModal
      onAccessibilityEscape={onClose}
      onLayout={({ nativeEvent: { layout } }) => setBox({ height: layout.height, width: layout.width })}
      style={{ flex: 1 }}
    >
      {/* Android's. iOS takes the style of the screen underneath. */}
      <StatusBar barStyle="light-content" />
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, faded]} />
      {box != null && file != null && (
        <PageList
          box={box}
          drag={drag}
          files={files}
          // A turned phone, or a file that syncs in or goes, lays the pages out again, at fit and at the one on screen.
          key={`${box.width}x${box.height} ${ids.join()}`}
          onDismiss={onClose}
          onPage={(at) => {
            if (ids[at] != null && ids[at] !== file.id) setCurrent({ id: ids[at], index: at })
          }}
          onTap={controls.tap}
          start={index}
          video={video}
        />
      )}
      {bar?.(file, shown)}
      {file?.source != null && host != null && (
        <SourcePreview host={host} room={video?.failed ? 0 : video?.room} shown={shown} url={file.source} />
      )}
      {playable && file.guid != null && (
        <VideoSession controls={controls} guid={file.guid} id={file.id} key={file.id} shown={shown} tell={tell} />
      )}
    </GestureHandlerRootView>
  )
}

const styles = StyleSheet.create({ backdrop: { backgroundColor: '#000' } })
