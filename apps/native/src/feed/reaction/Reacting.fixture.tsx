import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { withOwnEmoji } from '@grnyte/shared/entities/feed/reaction/chips'
import { useState, type ReactNode } from 'react'
import type { FeedEntity } from '../rows/entity'

interface Props {
  children: (entry: { onReact: (eventId: number, emoji: string | undefined) => void; view: View }) => ReactNode
  view: View
}
type View = EventCardView<FeedEntity>

/** Gives an entry a view that keeps what the reader taps, as the saved data will. */
export function Reacting({ children, view: first }: Props) {
  const [view, setView] = useState(first)
  const onReact = (eventId: number, emoji: string | undefined) => {
    const react = <B extends NonNullable<View['bars']>[number]>(bar: B) =>
      bar.eventId === eventId ? { ...bar, chips: withOwnEmoji(bar.chips, emoji, 'Ada') } : bar
    setView((before) => ({
      ...before,
      bars: before.bars?.map(react),
      rows: before.rows.map((row) => ({ ...row, bar: row.bar && react(row.bar) })),
    }))
  }
  return children({ onReact, view })
}
