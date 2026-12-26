import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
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
export function AscentEntry({ last, now, onPerson, view, ...reader }: Props) {
  const { accolade, files, overflowCount, rows } = view
  const photos = <PhotoStrip files={isSingle(rows, overflowCount) ? files : []} onOpen={reader.onMedia} />
  return (
    <FeedEntry last={last} now={now} onPerson={onPerson} view={view}>
      {accolade == null && photos}
      <ClimbGroup claim={accolade} files={files} more={overflowCount} rows={rows} {...reader} />
      {accolade != null && photos}
    </FeedEntry>
  )
}
