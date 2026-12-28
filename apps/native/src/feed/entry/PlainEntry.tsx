import type { ComponentProps } from 'react'
import { StyleSheet } from 'react-native'
import type { MediaFile } from '../../media/files'
import { ChangesRow } from '../change/ChangesRow'
import type { ChangeReader } from '../change/values'
import type { FeedView } from '../rows/entity'
import { PhotoStrip } from '../rows/PhotoStrip'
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
      <ChangesRow changed={view.changed} first reader={{ gradeOf, imperial, now: entry.now }} style={styles.changes} />
      <EntryBars bars={barsOf(view)} onReact={onReact} />
    </FeedEntry>
  )
}

const styles = StyleSheet.create({
  // The entry keeps the page's margin already.
  changes: { marginHorizontal: 0 },
})
