import { m } from '../../../../paraglide/messages'
import { CountLine } from '../../../../profile/routes/list/CountLine'
import type { RowsState } from '../../../../sync/read/missing'
import { AscentList } from '../../../list/AscentList'
import { noticeOf } from '../notice'
import { SessionRows, type RowsProps } from './SessionRows'

interface Props extends RowsProps {
  /** The page is in front: a screen reader hears why there are no days. */
  announce?: boolean
  onExplore: () => void
  onRetry: () => void
  /** Of the days: they show whatever else is missing. */
  state: RowsState
}

const nothing = () => undefined

/** All days of one climber's logbook, or why there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function SessionList({ announce, onExplore, onRetry, state, ...rows }: Props) {
  if (state === 'rows') return <SessionRows {...rows} />
  const why = noticeOf(state, { onExplore, onRetry })
  // The invite is the profile's: a page of one list says that it is empty.
  const notice = why && state === 'empty' ? { ...why, title: m.ascents_none_title() } : why
  return (
    <AscentList
      bottom={rows.bottom}
      // The days' headings then stand where their placeholders stood.
      header={state === 'loading' ? <CountLine value={undefined} /> : undefined}
      items={[]}
      loading={state === 'loading'}
      notice={notice && { ...notice, announce }}
      renderRow={nothing}
    />
  )
}
