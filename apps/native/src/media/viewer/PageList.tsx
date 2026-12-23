import { useRef, useState } from 'react'
import { FlatList } from 'react-native-gesture-handler'
import type { SharedValue } from 'react-native-reanimated'
import type { MediaFile } from '../files'
import { MediaPage } from './page/MediaPage'
import type { Size } from './page/zoom'

type Props = {
  box: Size
  drag: SharedValue<number>
  files: MediaFile[]
  onDismiss: () => void
  /** Told the page on screen, as it scrolls. */
  onPage: (index: number) => void
  onTap: () => void
  start: number
}

/** The files side by side, a page each. */
export function PageList({ box, drag, files, onDismiss, onPage, onTap, start }: Props) {
  const list = useRef<FlatList<MediaFile>>(null)
  const [zoomed, setZoomed] = useState<string>()
  return (
    <FlatList
      data={files}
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
          onZoomed={(next) => setZoomed(next ? item.id : undefined)}
          zoomed={zoomed === item.id}
        />
      )}
      scrollEnabled={zoomed == null}
      scrollEventThrottle={32}
      showsHorizontalScrollIndicator={false}
      windowSize={3}
    />
  )
}
