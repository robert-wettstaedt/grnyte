import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import type { ComponentProps } from 'react'
import type { MediaFile } from '../../media/files'
import type { FeedEntity } from '../rows/entity'
import { PhotoStrip } from '../rows/PhotoStrip'
import { barsOf } from './bars/bars'
import { EntryBars } from './bars/EntryBars'
import { FeedEntry } from './FeedEntry'

interface Props extends Omit<ComponentProps<typeof FeedEntry>, 'children' | 'view'> {
  onMedia: (file: MediaFile) => void
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  view: EventCardView<FeedEntity>
}

/** An entry of a kind that has no look of its own: what happened, added photos and the reactions. */
export function PlainEntry({ onMedia, onReact, view, ...entry }: Props) {
  return (
    <FeedEntry {...entry} view={view}>
      {/* A quiet edit is one line, also when it is about a video. */}
      <PhotoStrip files={view.tier === 'compact' ? [] : view.files} onOpen={onMedia} />
      <EntryBars bars={barsOf(view)} onReact={onReact} />
    </FeedEntry>
  )
}
