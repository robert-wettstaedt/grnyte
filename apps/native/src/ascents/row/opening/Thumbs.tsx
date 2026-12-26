import { useEffect, useRef, useState } from 'react'
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { useReducedMotion } from '../../../loading/reducedMotion'
import type { MediaFile } from '../../../media/files'
import { MediaTile } from '../../../media/grid/MediaTile'
import { ROW_SPRING } from '../../../ui/motion/useLayoutMotion'

const LARGE = 96
const SMALL = 64
// 48 while small, the least a finger needs on Android.
const NARROWEST = 72
// Enough to reach a phone's edge. shortcut: a tablet's edge needs more if all of them are upright; count by `aspect` then.
const CLOSED = 12

type Props = {
  files: MediaFile[]
  large: boolean
  /** The room at the right that the strip runs through, up to the row's edge. */
  margin: number
  onOpen: (file: MediaFile) => void
}

/** An ascent's photos and videos in one strip. It grows with the row, and scrolls once it is large. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories, checked on devices
export function Thumbs({ files, large, margin, onOpen }: Props) {
  const still = useReducedMotion()
  // Until it is opened, a row does not load all of its photos. Once opened it keeps them, or closing would cut the strip.
  const [opened, setOpened] = useState(large)
  if (large && !opened) setOpened(true)
  const strip = useRef<ScrollViewInstance>(null)
  // Laid out large and drawn smaller: a scale moves without a new layout in every frame.
  const scale = large ? 1 : SMALL / LARGE
  const grown = useAnimatedStyle(() => ({
    transform: [{ scale: still ? scale : withSpring(scale, ROW_SPRING) }],
  }))
  useEffect(() => {
    if (!large) strip.current?.scrollTo({ animated: !still, x: 0 })
  }, [large, still])
  return (
    <View style={{ height: LARGE * scale, marginRight: -margin }}>
      <ScrollView
        contentContainerStyle={{ paddingRight: margin }}
        horizontal
        ref={strip}
        scrollEnabled={large}
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
      >
        <Animated.View style={[styles.strip, grown]}>
          {(opened ? files : files.slice(0, CLOSED)).map((file) => (
            <MediaTile
              compact
              file={file}
              height={LARGE}
              key={file.id}
              minWidth={NARROWEST}
              onPress={() => onOpen(file)}
              uncredited
            />
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  scroll: { height: LARGE, left: 0, position: 'absolute', right: 0, top: 0 },
  strip: { flexDirection: 'row', gap: 10, transformOrigin: 'left top' },
})
