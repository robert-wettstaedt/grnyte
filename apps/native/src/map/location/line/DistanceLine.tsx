import { useState } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig } from 'react-native-reanimated'
import { Icon } from '../../../icons/Icon'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { PressableRow } from '../../../ui/press/PressableRow'

interface Props {
  kind: 'ask' | 'distance' | 'none' | 'waiting'
  /** With `ask` the line is a button. */
  onAsk: () => void
  words: string
}

/** Milliseconds of a fade. With reduced motion the words change at once. */
const FADE = 150
const arriving = FadeIn.duration(FADE)
const leaving = FadeOut.duration(FADE)

/** As tall as a finger needs on each system, in every state: nothing below moves when one becomes the other. */
const HEIGHT = Platform.OS === 'ios' ? 44 : 48

/** Where a place is from here, in one line, or the offer to say so. With `none` from the start it takes no room. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function DistanceLine({ kind, onAsk, words }: Props) {
  const { muted, text, tint } = useTheme()
  const { fontScale } = useWindowDimensions()
  // The pin grows with the text.
  const pin = 14 * fontScale
  /** As it was when the place opened: neither a refusal nor a late permission moves the buttons below. */
  const [room] = useState(kind !== 'none')
  /** The tallest it was at this text size: large text wraps, and the room stays also without the line. */
  const [tallest, setTallest] = useState({ fontScale, height: HEIGHT })
  if (tallest.fontScale !== fontScale) setTallest({ fontScale, height: HEIGHT })
  if (!room) return null

  const asking = kind === 'ask'
  // The violet is hard to read on iOS's dark glass.
  const offer = Platform.OS === 'ios' ? text : tint
  const color = asking ? offer : muted
  const line = (
    <>
      <Icon color={color} name="map-pin" size={pin} />
      <ThemedText style={[styles.text, { color }]}>{words}</ThemedText>
    </>
  )
  return (
    <View
      onLayout={({ nativeEvent }) =>
        setTallest((was) => ({ ...was, height: Math.max(was.height, nativeEvent.layout.height) }))
      }
      style={{ minHeight: tallest.height }}
    >
      {/* A place opens with its line in place, and closes with it. */}
      <LayoutAnimationConfig skipEntering skipExiting>
        {kind !== 'none' && (
          <Animated.View entering={arriving} exiting={leaving} key={kind}>
            {asking ? (
              <PressableRow
                accessibilityRole="button"
                onPress={onAsk}
                style={[styles.line, styles.offer]}
                testID="showDistance"
              >
                {line}
              </PressableRow>
            ) : (
              <View accessible style={styles.line} testID="distance">
                {line}
              </View>
            )}
          </Animated.View>
        )}
      </LayoutAnimationConfig>
    </View>
  )
}

const styles = StyleSheet.create({
  line: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 6,
    minHeight: HEIGHT,
    paddingHorizontal: 16,
  },
  // Its words stand where those of the distance do.
  offer: { borderRadius: HEIGHT / 2, marginHorizontal: 4, paddingHorizontal: 12 },
  text: { flexShrink: 1, fontSize: 15, fontVariant: ['tabular-nums'], lineHeight: 20 },
})
