import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { ARROW } from '../../ascents/row/opening/Arrow'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import { GROUP, useFirstLineInset } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { LINK_ROOM } from '../../ui/press/linkRoom'
import { PressableButton } from '../../ui/press/PressableButton'
import { PressableRow } from '../../ui/press/PressableRow'
import { Sentence } from './sentence/Sentence'
import { detailOf, sentenceOf, spokenEntry, type EntryView } from './sentence/words'

interface Props {
  /** What the entry is about, below the sentence and as wide as the card. Each part ends with its own room. */
  children?: ReactNode
  /** What the entry boasts about, above the sentence. */
  claim?: ReactNode
  /** Leaves room at the end of its first line for the arrow that closes it (`EditEntry`). */
  closes?: boolean
  /** The time the list read once (`useNow`). */
  now: number
  /** Opens what the entry is about. With it the sentence and the line below are a link. */
  onOpen?: () => void
  /** Opens the page of the person who acted. Without it, or without a person to open, the avatar is no link. */
  onPerson?: () => void
  view: EntryView
}

/** One entry of the feed: who did what and when, in a card (`EntryCard`). A name on its way holds the sentence back. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedEntry({ children, claim, closes = false, now, onOpen, onPerson, view }: Props) {
  const { muted } = useTheme()
  const marginTop = useFirstLineInset(ROW_AVATAR)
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
    // Its height moves with what opens inside it, and so do the entries below.
    <Animated.View layout={spring}>
      {claim}
      <View style={[styles.head, closes && styles.room]}>
        <PressableButton
          accessibilityElementsHidden={!linked}
          accessibilityLabel={actor.name}
          accessibilityRole="link"
          disabled={!linked}
          focusable={linked}
          hitSlop={4}
          importantForAccessibility={linked ? 'yes' : 'no-hide-descendants'}
          onPress={onPerson}
          // Beside large text it stands in the middle of the first line.
          style={[styles.avatar, { marginTop }]}
        >
          <Avatar name={actor.name || undefined} />
        </PressableButton>
        {onOpen == null ? (
          <View accessibilityLabel={spokenEntry(parts, detail)} accessible style={styles.text}>
            {words}
          </View>
        ) : (
          <PressableRow
            accessibilityLabel={spokenEntry(parts, detail)}
            accessibilityRole="link"
            onPress={onOpen}
            style={[styles.text, LINK_ROOM]}
            testID="entryLink"
          >
            {words}
          </PressableRow>
        )}
      </View>
      {children}
    </Animated.View>
  )
}

/** Above and below the words of an entry. */
export const ENTRY_SPACE = 12
/** The arrow and the gap before it. */
export const CLOSE_ROOM = ARROW + 12

const styles = StyleSheet.create({
  // Not as high as the words, or its ripple would be.
  avatar: { alignSelf: 'flex-start', borderRadius: ROW_AVATAR / 2 },
  detail: { fontSize: 13, lineHeight: 18 },
  head: { flexDirection: 'row', gap: 12, paddingHorizontal: GROUP.padding, paddingVertical: ENTRY_SPACE },
  room: { paddingRight: GROUP.padding + CLOSE_ROOM },
  text: { flex: 1, gap: 2 },
})
