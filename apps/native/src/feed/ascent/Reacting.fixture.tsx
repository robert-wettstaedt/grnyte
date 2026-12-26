import type { EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import { withOwnEmoji } from '@grnyte/shared/entities/feed/reaction/chips'
import { useState, type ComponentProps } from 'react'
import { AscentEntry } from './AscentEntry'

/** An entry that keeps what the reader taps, as the saved data will. */
export function Reacting(props: ComponentProps<typeof AscentEntry>) {
  const [view, setView] = useState(props.view)
  return (
    <AscentEntry
      {...props}
      onReact={(eventId, emoji) => {
        const react = (bar: EventReactionBar): EventReactionBar =>
          bar.eventId === eventId ? { ...bar, chips: withOwnEmoji(bar.chips, emoji, 'Ada') } : bar
        setView((before) => ({
          ...before,
          bars: before.bars?.map(react),
          rows: before.rows.map((row) => ({ ...row, bar: row.bar && react(row.bar) })),
        }))
      }}
      view={view}
    />
  )
}
