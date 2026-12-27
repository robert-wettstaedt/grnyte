import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import { GROUP, SEPARATOR } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { Sentence, SENTENCE_LINE } from './Sentence'
import { detailOf, sentenceOf, spokenEntry, type EntryView } from './words'

interface Props {
  /** What the entry is about, below the sentence and as wide as the entry. */
  children?: ReactNode
  /** The last of its list: no line below it. */
  last?: boolean
  /** The time the list read once (`useNow`). */
  now: number
  /** Opens what the entry is about. With it the sentence and the line below are a link. */
  onOpen?: () => void
  /** Opens the page of the person who acted. Without it, or without a person to open, the avatar is no link. */
  onPerson?: () => void
  view: EntryView
}

/** One entry of the feed: who did what and when, open on the page. A name on its way holds the sentence back. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedEntry({ children, last = false, now, onOpen, onPerson, view }: Props) {
  const { border, muted } = useTheme()
  const { fontScale } = useWindowDimensions()
  const { actor } = view
  const { spring } = useLayoutMotion()
  const parts = sentenceOf(view)
  const detail = detailOf(view, now)
  const linked = onPerson != null && actor.id != null && actor.name !== ''
  const words = (
    <>
      <Sentence parts={parts} />
      <Text style={[styles.detail, { color: muted }]}>{detail}</Text>
    </>
  )
  return (
    // Its height moves with what opens inside it, and so do the line at its end and the entries below.
    <Animated.View layout={spring} style={styles.entry}>
      <View style={styles.head}>
        <Pressable
          accessibilityElementsHidden={!linked}
          accessibilityLabel={actor.name}
          accessibilityRole="link"
          disabled={!linked}
          focusable={linked}
          hitSlop={4}
          importantForAccessibility={linked ? 'yes' : 'no-hide-descendants'}
          onPress={onPerson}
          // Beside large text it stands in the middle of the first line.
          style={({ pressed }) => [
            { marginTop: Math.max(0, (SENTENCE_LINE * fontScale - ROW_AVATAR) / 2) },
            pressed && styles.pressed,
          ]}
        >
          <Avatar name={actor.name || undefined} />
        </Pressable>
        {onOpen == null ? (
          <View accessibilityLabel={spokenEntry(parts, detail)} accessible style={styles.text}>
            {words}
          </View>
        ) : (
          <Pressable
            accessibilityLabel={spokenEntry(parts, detail)}
            accessibilityRole="link"
            onPress={onOpen}
            style={({ pressed }) => [styles.text, pressed && styles.pressed]}
            testID="entryLink"
          >
            {words}
          </Pressable>
        )}
      </View>
      {children}
      {SEPARATOR && !last && (
        <Animated.View layout={spring} style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  // Android has no line between entries, only the space of both.
  entry: { gap: 12, paddingHorizontal: GROUP.margin, paddingVertical: Platform.OS === 'ios' ? 14 : 12 },
  head: { flexDirection: 'row', gap: 12 },
  pressed: { opacity: 0.6 },
  separator: { left: 0, right: 0 },
  text: { flex: 1, gap: 2 },
})
