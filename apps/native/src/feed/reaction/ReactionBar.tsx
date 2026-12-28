import type { EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import type { ReactionChip as Reaction } from '@grnyte/shared/entities/feed/reaction/chips'
import { useState } from 'react'
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { switchedOn } from '../../feedback/haptics'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { AddReaction } from './AddReaction'
import { ROW_GAP } from './Chip'
import { ReactionChip } from './ReactionChip'
import { Reactors } from './Reactors'
import { chosen, takesLast } from './rules'

interface Props {
  /** Shows the button to react. The reader's own event never has it. */
  adds: boolean
  bar: EventReactionBar
  /** What the reader holds from now on, or nothing. */
  onReact: (emoji: string | undefined) => void
  /** The room around it, only while it shows. */
  style?: StyleProp<ViewStyle>
}

/** The reactions to one event, or to all a row is about. Nothing while it has neither a reaction nor the button. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ReactionBar({ adds, bar: { chips, readonly }, onReact, style }: Props) {
  const motion = useLayoutMotion()
  // The button's own bubble took the last reaction back: it still has to close, and the reader can choose again.
  const [emptied, setEmptied] = useState(false)
  // What the sheet of people opened with. It stays while the sheet closes, also when the last reaction went.
  const [held, setHeld] = useState<Reaction[]>()
  const [who, setWho] = useState(false)
  const own = chips.find(({ mine }) => mine)?.emoji
  const button = !readonly && (adds || emptied)
  const react = (tapped: string) => {
    const emoji = chosen(chips, tapped)
    if (emoji != null) switchedOn()
    onReact(emoji)
  }
  return (
    <LayoutAnimationConfig skipEntering>
      {(button || chips.length > 0) && (
        <Animated.View
          entering={motion.fadeIn}
          exiting={motion.fadeOut}
          layout={motion.spring}
          style={[styles.bar, style]}
        >
          {chips.map((chip) => (
            <ReactionChip
              chip={chip}
              key={chip.emoji}
              onPress={
                readonly
                  ? undefined
                  : () => {
                      setEmptied(false)
                      react(chip.emoji)
                    }
              }
              onWho={() => {
                setHeld(chips)
                setWho(true)
              }}
            />
          ))}
          {button && (
            <AddReaction
              onChoose={(emoji) => {
                if (takesLast(chips, emoji)) setEmptied(true)
                react(emoji)
              }}
              own={own}
            />
          )}
        </Animated.View>
      )}
      {held && <Reactors held={held} live={chips} onClose={() => setWho(false)} open={who && chips.length > 0} />}
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  bar: {
    columnGap: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    marginTop: 8,
    rowGap: ROW_GAP,
  },
})
