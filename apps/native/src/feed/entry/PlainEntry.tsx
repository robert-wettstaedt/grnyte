import type { ComponentProps } from 'react'
import type { MediaFile } from '../../media/files'
import { ChangesRow } from '../change/ChangesRow'
import type { ChangeReader } from '../change/values'
import type { FeedView } from '../rows/entity'
import { PhotoStrip } from '../rows/photos/PhotoStrip'
import { barsOf } from './bars/bars'
import { EntryBars } from './bars/EntryBars'
import { FeedEntry } from './FeedEntry'

interface Props extends Omit<ChangeReader, 'now'>, Omit<ComponentProps<typeof FeedEntry>, 'children' | 'view'> {
  onMedia: (file: MediaFile) => void
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  view: FeedView
}

/** An entry of a kind that has no look of its own: what happened, added photos and the reactions. */
export function PlainEntry({ gradeOf, imperial, onMedia, onReact, view, ...entry }: Props) {
  return (
    <FeedEntry {...entry} view={view}>
      <PhotoStrip files={view.files} onOpen={onMedia} />
      <ChangesRow changed={view.changed} reader={{ gradeOf, imperial, now: entry.now }} />
      <EntryBars bars={barsOf(view)} lined={!!view.changed?.length} onReact={onReact} />
    </FeedEntry>
  )
}
