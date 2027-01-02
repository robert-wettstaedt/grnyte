import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { useState, type ReactElement } from 'react'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { ProfileSection } from '../../../profile/ProfileSection'
import { SeeAllRow } from '../../../route/section/SeeAllRow'
import type { RowsState } from '../../../sync/read/missing'
import { AscentList, type FooterPart } from '../../list/AscentList'
import type { LogbookAscent } from '../ascent'
import { LogbookRow, type RowContent } from '../LogbookRow'
import { ascentCount, dayItems, DAYS } from './days'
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
  /** Opens the page with all days. */
  onAll: () => void
  onExplore: () => void
  onRetry: () => void
  /** What a row shows and does, except for its place and whether it is open. */
  rowOf: (ascent: LogbookAscent) => RowContent
  /** Below "Show all": what the whole logbook lists, each with its title. */
  sections?: readonly Omit<FooterPart, 'leaves'>[]
  state: RowsState
  /** Every ascent is among the days: their number may show. */
  whole: boolean
}

/** Between the last day and the row that leads to all of them. */
const ABOVE_ALL = { marginTop: 12 }

/** One climber's ascents of the latest days and a way to all of them, or why there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function LogbookList({
  announce,
  bottom,
  days,
  header,
  now,
  onAll,
  onExplore,
  onRetry,
  rowOf,
  sections = [],
  state,
  whole,
}: Props) {
  const [open, setOpen] = useState<readonly string[]>([])
  // From the latest state: a second quick tap comes before the first one is drawn.
  const toggle = (uuid: string) =>
    setOpen((last) => (last.includes(uuid) ? last.filter((other) => other !== uuid) : [...last, uuid]))
  const notice = noticeOf(state, { onExplore, onRetry })
  return (
    <AscentList
      bottom={bottom}
      footer={[
        ...(days.length > DAYS
          ? [
              {
                element: (
                  <View style={ABOVE_ALL}>
                    <SeeAllRow
                      alone
                      label={whole ? m.search_showAll({ count: ascentCount(days) }) : m.ascents_showAll()}
                      onPress={onAll}
                      testID="allSessions"
                    />
                  </View>
                ),
                key: 'all',
                leaves: true,
              },
            ]
          : []),
        ...sections.map((section) => ({ ...section, leaves: true })),
      ]}
      header={
        <>
          {header}
          {!notice && <ProfileSection title={m.profile_recentSessions()} />}
        </>
      }
      items={dayItems(days.slice(0, DAYS), now)}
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
