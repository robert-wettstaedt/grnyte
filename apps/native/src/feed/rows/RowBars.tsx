import type { EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import type { StyleProp, ViewStyle } from 'react-native'
import { ReactionBar } from '../reaction/ReactionBar'

interface Props {
  /** Shows the button to react to what the row is about. */
  adds: boolean
  bar: EventReactionBar | undefined
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  /** Reactions to other events about the same thing, such as a second edit or a photo of its own. */
  others: EventReactionBar[]
  style?: StyleProp<ViewStyle>
}

/** The reactions in a row of several. Only the row's own have the button, or nothing would say what each is for. */
export function RowBars({ adds, bar, onReact, others, style }: Props) {
  return (
    <>
      {bar && <ReactionBar adds={adds} bar={bar} onReact={(emoji) => onReact(bar.eventId, emoji)} style={style} />}
      {others.map((other) => (
        <ReactionBar
          adds={false}
          bar={other}
          key={other.eventId}
          onReact={(emoji) => onReact(other.eventId, emoji)}
          style={style}
        />
      ))}
    </>
  )
}
