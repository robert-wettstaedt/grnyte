import { useLayoutEffect, useRef, useState, type ComponentRef } from 'react'
import { ScrollView, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import type { MediaFile } from '../../../media/files'
import { MediaTile } from '../../../media/grid/MediaTile'
import { useWindowSize } from '../../../shell/useWindowSize'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { inPlace, usePresence } from '../../../ui/motion/usePresence'
import { GAP, scrolls, starts, stripHeight, tileWidths } from './sizes'
import { StripTile } from './StripTile'

/** An entry's photos and videos from edge to edge of the card: one fills it, two share it, more scroll. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its sizes have tests, its states have stories
export function PhotoStrip({ files, onOpen }: { files: MediaFile[]; onOpen: (file: MediaFile) => void }) {
  const { spring } = useLayoutMotion()
  const still = useReducedMotion()
  const low = useWindowSize().height === 'compact'
  const [card, setCard] = useState(0)
  const frame = useRef<ComponentRef<typeof Animated.View>>(null)
  // Before the first paint, or a wide card would grow once its width is known.
  useLayoutEffect(() => setCard(frame.current?.getBoundingClientRect().width ?? 0), [])
  // Only a photo that joins later widens from nothing, never one of an entry that is drawn or scrolled back to.
  const [drawn, setDrawn] = useState(files.length === 0)
  const { drop, present } = usePresence(files, inPlace)

  const height = stripHeight(card, low)
  const widths = tileWidths(
    files.map(({ aspect, guid }) => (guid == null ? (aspect ?? 1) : undefined)),
    card,
    height,
  )
  const last = files.at(-1)
  const moves = scrolls(widths, card)
  const rests = starts(widths)
  const end = Math.max(0, (rests.at(-1) ?? 0) + (widths.at(-1) ?? 0) - card)
  const strip = useRef<ComponentRef<typeof ScrollView>>(null)
  const place = useRef(0)
  return (
    // Always there, so that its room opens and closes with the card. It follows the files, not a tile that still leaves.
    <Animated.View
      layout={spring}
      onLayout={({ nativeEvent }) => setCard(nativeEvent.layout.width)}
      ref={frame}
      style={[styles.strip, files.length > 0 ? { height, marginBottom: END } : styles.closed]}
    >
      {card > 0 && present.length > 0 && (
        <ScrollView
          // It comes to rest at the start of a photo, or at its end.
          decelerationRate="fast"
          horizontal
          // Android keeps the place of a strip that got shorter, with its photos past the edge.
          onContentSizeChange={(wide) => {
            const end = Math.max(0, wide - card)
            if (place.current > end) strip.current?.scrollTo({ animated: false, x: end })
          }}
          // After its first tiles are there.
          onLayout={() => setDrawn(true)}
          onScroll={({ nativeEvent }) => {
            place.current = nativeEvent.contentOffset.x
          }}
          ref={strip}
          scrollEnabled={moves}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          snapToOffsets={rests}
          // Its own height, so that the last photo is still there while the frame closes over it.
          style={[styles.photos, { height }]}
        >
          {present.map(({ item, leaving }) => {
            const at = files.indexOf(item)
            const width = widths[at] ?? 0
            return (
              <StripTile
                gap={item === last ? 0 : GAP}
                grows={drawn}
                id={item.id}
                key={item.id}
                leaving={leaving}
                onGone={drop}
                width={width}
              >
                <MediaTile
                  file={item}
                  fill
                  height={height}
                  // Android's snapping no longer brings a photo that a keyboard reaches into view, and offers only those in view.
                  onFocus={() =>
                    moves &&
                    at >= 0 &&
                    strip.current?.scrollTo({ animated: !still, x: Math.min(Math.max(0, rests[at] - BEFORE), end) })
                  }
                  onPress={() => onOpen(item)}
                  square
                  uncredited
                />
              </StripTile>
            )
          })}
        </ScrollView>
      )}
    </Animated.View>
  )
}

/** Of the photo before the focused one, so that a keyboard can go back to it. */
const BEFORE = 40
/** Below the photos, before what follows in the card. */
const END = 12

const styles = StyleSheet.create({
  closed: { height: 0 },
  photos: { flexGrow: 0, flexShrink: 0 },
  strip: { overflow: 'hidden' },
})
