import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { PressableButton } from '../../ui/press/PressableButton'
import { EntryHead } from './sentence/EntryHead'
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
  const { actor } = view
  const { spring } = useLayoutMotion()
  const parts = sentenceOf(view)
  const detail = detailOf(view, now)
  const linked = onPerson != null && actor.id != null && actor.name !== ''
  return (
    // Its height moves with what opens inside it, and so do the entries below.
    <Animated.View layout={spring}>
      {claim}
      <EntryHead
        closes={closes}
        detail={detail}
        lead={
          <PressableButton
            accessibilityElementsHidden={!linked}
            accessibilityLabel={actor.name}
            accessibilityRole="link"
            disabled={!linked}
            focusable={linked}
            hitSlop={4}
            importantForAccessibility={linked ? 'yes' : 'no-hide-descendants'}
            onPress={onPerson}
            style={styles.avatar}
          >
            <Avatar name={actor.name || undefined} />
          </PressableButton>
        }
        onOpen={onOpen}
        parts={parts}
        spoken={spokenEntry(parts, detail)}
      />
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Not as high as the words, or its ripple would be.
  avatar: { borderRadius: ROW_AVATAR / 2 },
})
