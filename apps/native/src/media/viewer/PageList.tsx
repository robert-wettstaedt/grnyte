import { useState } from 'react'
import type { FlatList } from 'react-native'
import { GestureDetector, useNativeGesture } from 'react-native-gesture-handler'
import Animated, {
  scrollTo,
  useAnimatedProps,
  useAnimatedReaction,
  useAnimatedRef,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated'
import type { MediaFile } from '../files'
import { MediaPage } from './page/MediaPage'
import type { Size } from './page/zoom'
import type { Told } from './video/VideoSession'

type Props = {
  box: Size
  drag: SharedValue<number>
  files: MediaFile[]
  onDismiss: () => void
  /** Told the page on screen, as it scrolls. */
  onPage: (index: number) => void
  onTap: () => void
  start: number
  video?: Pick<Told, 'failed' | 'id' | 'player'>
}

/** The files side by side, a page each. */
export function PageList({ box, drag, files, onDismiss, onPage, onTap, start, video }: Props) {
  const list = useAnimatedRef<FlatList<MediaFile>>()
  const [zoomed, setZoomed] = useState<string>()
  /** The page the first finger is on, and the same once there is a second one. */
  const held = useSharedValue<number | undefined>(undefined)
  const pinched = useSharedValue<number | undefined>(undefined)
  const scroll = useNativeGesture({ disallowInterruption: true, shouldCancelWhenOutside: false })
  // On the UI thread: after a render the list has already moved.
  const scrolling = useAnimatedProps(() => ({ scrollEnabled: zoomed == null && pinched.get() == null }))
  // The first finger may have pulled the next page in before the second one landed.
  useAnimatedReaction(
    () => pinched.get(),
    (at) => {
      if (at != null) scrollTo(list, box.width * at, 0, true)
    },
  )
  return (
    <GestureDetector gesture={scroll}>
      <Animated.FlatList
        animatedProps={scrolling}
        data={files}
        extraData={video}
        getItemLayout={(_, at) => ({ index: at, length: box.width, offset: box.width * at })}
        horizontal
        initialNumToRender={1}
        initialScrollIndex={start}
        keyExtractor={(page) => page.id}
        maxToRenderPerBatch={1}
        // Not the end of the momentum: Android tells of none when a screen reader scrolls.
        onScroll={({ nativeEvent: { contentOffset, layoutMeasurement } }) => {
          // A turned phone moves the pages before they are laid out for it.
          if (Math.abs(layoutMeasurement.width - box.width) < 1) onPage(Math.round(contentOffset.x / box.width))
        }}
        pagingEnabled
        ref={list}
        renderItem={({ index, item }) => (
          <MediaPage
            box={box}
            drag={drag}
            file={item}
            onDismiss={onDismiss}
            // Android scrolls no paged list to what a keyboard or a screen reader focuses.
            onFocus={() => list.current?.scrollToIndex({ animated: false, index })}
            onTap={onTap}
            onZoomed={(next) => setZoomed((now) => (next ? item.id : now === item.id ? undefined : now))}
            pages={{ at: index, held, pinched, scroll }}
            player={video?.id === item.id ? video.player : undefined}
            playFailed={video?.id === item.id && video.failed}
            zoomed={zoomed === item.id}
          />
        )}
        scrollEventThrottle={32}
        showsHorizontalScrollIndicator={false}
        windowSize={3}
      />
    </GestureDetector>
  )
}
