import { useState, type ComponentProps } from 'react'
import { FeedList } from '../../feed/page/FeedList'
import { useTop } from '../../feed/page/useTop'
import { thingTarget } from '../../pages/target'
import { m } from '../../paraglide/messages'
import { cardFor } from '../../push/push'
import { PushOffer } from '../../push/PushOffer'
import type { GradeOf } from '../../settings/useGradeOf'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { readNotice } from '../../ui/notice/readNotice'
import type { InboxItem } from '../data/row'
import type { InboxState } from '../data/state'
import { InboxRow } from '../row/InboxRow'
import { sentenceLeads, type Lead } from './leads'

interface Props {
  /** Whether the reader sees the page, so that a notice is read out. */
  announce: boolean
  bottom?: number
  gradeOf: GradeOf
  now: number
  offer: ComponentProps<typeof PushOffer>
  onFeed: () => void
  onOpen: (lead: Lead) => void
  onRetry: () => void
  rows: readonly InboxItem[]
  state: InboxState
}

/** The notifications under a heading for each day, or why there are none, below the offer to turn them on. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function InboxList({ announce, bottom, gradeOf, now, offer, onFeed, onOpen, onRetry, rows, state }: Props) {
  const { atTop, away, list } = useTop({ keepsPlace: true })
  if (away && rows.length === 0) atTop()
  // Kept in place while the rows move up to where the offer was, iOS would leave a gap above them.
  const offered = cardFor(offer.view, true) != null
  const [wasOffered, setWasOffered] = useState(offered)
  const [movesUp, setMovesUp] = useState(false)
  if (offered !== wasOffered) {
    setWasOffered(offered)
    setMovesUp(!offered)
  }
  const notice: ContentNoticeProps | undefined =
    state === 'empty'
      ? {
          action: { label: m.notifications_emptyAction(), onPress: onFeed },
          description: m.notifications_emptyBody(),
          icon: 'bell',
          title: m.notifications_empty(),
        }
      : state === 'failed' || state === 'notDownloaded'
        ? readNotice(state, onRetry)
        : undefined
  return (
    <FeedList
      bottom={bottom}
      header={<PushOffer {...offer} />}
      // At the top nothing is kept: the offer or a new row would come in above the edge, out of sight.
      keepsPlace={away && !movesUp}
      list={{
        ...list,
        onScrollBeginDrag: () => {
          list.onScrollBeginDrag()
          setMovesUp(false)
        },
      }}
      loading={state === 'loading'}
      notice={notice && { ...notice, announce }}
      now={now}
      renderEntry={({ source, ...view }) => {
        const lead = sentenceLeads(source)
        return (
          <InboxRow
            gradeOf={gradeOf}
            now={now}
            onAbout={() => view.about && onOpen(thingTarget(view.about.ref))}
            onOpen={lead && (() => onOpen(lead))}
            view={view}
          />
        )
      }}
      views={rows.map(({ source, view }) => ({ ...view, source }))}
    />
  )
}
