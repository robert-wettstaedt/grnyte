import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Avatar } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import { GROUP, SEPARATOR } from '../../ui/group'
import { Sentence } from './Sentence'
import { detailOf, sentenceOf, spokenEntry, type EntryView } from './words'

interface Props {
  /** What the entry is about, below the sentence and as wide as the entry. */
  children?: ReactNode
  /** The last of its list: no line below it. */
  last?: boolean
  /** The time the list read once (`useNow`). */
  now: number
  /** Opens the page of the person who acted. Without it, or without a person to open, the avatar is no link. */
  onPerson?: () => void
  view: EntryView
}

/** One entry of the feed: who did what and when, open on the page. A name on its way holds the sentence back. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedEntry({ children, last = false, now, onPerson, view }: Props) {
  const { border, muted } = useTheme()
  const { actor } = view
  const parts = sentenceOf(view)
  const detail = detailOf(view, now)
  const linked = onPerson != null && actor.id != null && actor.name !== ''
  return (
    <View style={styles.entry}>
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
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Avatar name={actor.name || undefined} />
        </Pressable>
        <View accessibilityLabel={spokenEntry(parts, detail)} accessible style={styles.text}>
          <Sentence parts={parts} />
          <Text style={[styles.detail, { color: muted }]}>{detail}</Text>
        </View>
      </View>
      {children}
      {SEPARATOR && !last && <View style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />}
    </View>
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
