import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { ComponentProps } from 'react'
import type { FeedEntity } from '../ascent/entity'
import { barsOf } from './bars/bars'
import { EntryBars } from './bars/EntryBars'
import { FeedEntry } from './FeedEntry'

interface Props extends Omit<ComponentProps<typeof FeedEntry>, 'children' | 'view'> {
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  view: EventCardView<FeedEntity>
}

/** An entry of a kind that has no look of its own: what happened, and the reactions. */
export function PlainEntry({ onReact, view, ...entry }: Props) {
  return (
    <FeedEntry {...entry} view={view}>
      <EntryBars bars={barsOf(view)} onReact={onReact} />
    </FeedEntry>
  )
}
