import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { useState, type ComponentProps, type ReactElement } from 'react'
import { m } from '../../../paraglide/messages'
import { ProfileSection } from '../../../profile/ProfileSection'
import type { RowsState } from '../../../sync/read/missing'
import { AscentList, type FooterPart } from '../../list/AscentList'
import type { LogbookAscent } from '../ascent'
import { LogbookRow } from '../LogbookRow'
import { dayItems, DAYS } from './days'
import { MoreDays } from './MoreDays'
import { noticeOf } from './notice'

interface Props {
  /** The page is in front: a screen reader hears why there are no rows. */
  announce?: boolean
  /** The room the content leaves free at its end, for the bar. */
  bottom?: number
  days: readonly AscentDay<LogbookAscent>[]
  /** Above the days and scrolling with them. */
  header: ReactElement
  now: number
  /** Left out for another climber, who is not invited to log. */
  onExplore?: () => void
  onRetry: () => void
  /** What a row shows and does, except for its place and whether it is open. */
  rowOf: (ascent: LogbookAscent) => Omit<ComponentProps<typeof LogbookRow>, 'expanded' | 'first' | 'last' | 'onToggle'>
  /** Below "Show more": what the whole logbook lists, each with its title. */
  sections?: readonly Omit<FooterPart, 'leaves'>[]
  state: RowsState
}

/** One climber's ascents by day, the latest days first and more on request, or why there are none. */
export function LogbookList({
  announce,
  bottom,
  days,
  header,
  now,
  onExplore,
  onRetry,
  rowOf,
  sections = [],
  state,
}: Props) {
  const [count, setCount] = useState(DAYS)
  const [open, setOpen] = useState<readonly string[]>([])
  // From the latest state: a second quick tap comes before the first one is drawn.
  const toggle = (uuid: string) =>
    setOpen((last) => (last.includes(uuid) ? last.filter((other) => other !== uuid) : [...last, uuid]))
  const notice = noticeOf(state, { onExplore, onRetry })
  return (
    <AscentList
      bottom={bottom}
      footer={[
        // Its own key: after a press only the button is another one, and the sections slide down.
        ...(days.length > count
          ? [{ element: <MoreDays onPress={() => setCount((last) => last + DAYS)} />, key: `more-${count}` }]
          : []),
        ...sections.map((section) => ({ ...section, leaves: true })),
      ]}
      header={
        <>
          {header}
          {!notice && <ProfileSection title={m.profile_recentSessions()} />}
        </>
      }
      items={dayItems(days.slice(0, count), now)}
      loading={state === 'loading'}
      notice={notice && { ...notice, announce }}
      renderRow={(ascent, { first, last }) => (
        <LogbookRow
          {...rowOf(ascent)}
          expanded={open.includes(ascent.uuid)}
          first={first}
          last={last}
          onToggle={() => toggle(ascent.uuid)}
        />
      )}
    />
  )
}
