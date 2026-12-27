import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { barsOf } from '../entry/bars/bars'
import { EntryBars } from '../entry/bars/EntryBars'
import { FeedEntry } from '../entry/FeedEntry'
import type { ClimbReader } from './Climb'
import { ClimbGroup } from './ClimbGroup'
import type { FeedEntity } from './entity'
import { PhotoStrip } from './PhotoStrip'
import { isSingle } from './rules'

interface Props extends ClimbReader {
  /** The last of its list: no line below it. */
  last?: boolean
  /** The time the list read once (`useNow`). */
  now: number
  onPerson?: () => void
  view: EventCardView<FeedEntity>
}

/** An entry about one ascent, its photos large, or a session with each climb's photos in its row. A claim comes before both. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function AscentEntry({ last, now, onPerson, view, ...reader }: Props) {
  const { accolade, files, overflowCount, rows } = view
  const single = isSingle(rows, overflowCount)
  const photos = <PhotoStrip files={single ? files : []} onOpen={reader.onMedia} />
  return (
    <FeedEntry last={last} now={now} onPerson={onPerson} view={view}>
      {accolade == null && photos}
      <ClimbGroup claim={accolade} files={files} more={overflowCount} rows={rows} {...reader} />
      {accolade != null && photos}
      {/* In a session each climb has its own. What has no row, as behind "2 more", shows none until #1614. */}
      {single && <EntryBars bars={barsOf(view)} onReact={reader.onReact} />}
    </FeedEntry>
  )
}
