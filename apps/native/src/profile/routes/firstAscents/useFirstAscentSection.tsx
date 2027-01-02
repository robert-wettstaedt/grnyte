import { useState } from 'react'
import { useOwnTypes } from '../../../ascents/own/useOwnTypes'
import { useGradeOf } from '../../../settings/useGradeOf'
import type { RowsState } from '../../../sync/read/missing'
import { SHOWN } from '../RouteCard'
import { useRouteRows } from '../useRouteRows'
import { FirstAscentSection } from './FirstAscentSection'
import { pendingOf, placeLine, shownOf, type Shown } from './section'
import { useFirstAscents } from './useFirstAscents'

interface Options {
  /** The state of the logbook above. */
  logbook: RowsState
  /** Opens the page with all first ascents. */
  onAll: () => void
  /** Opens a route. */
  onOpen: (id: number) => void
  /** Every ascent is among the logbook's days. */
  whole: boolean
}

/** The section "First ascents" of a climber's profile as a part of the page, if it shows. */
export function useFirstAscentSection({ logbook, onAll, onOpen, whole }: Options) {
  const { retry, routes, state } = useFirstAscents()
  const read = useRouteRows(routes.slice(0, SHOWN).map(({ id }) => id))
  const gradeOf = useGradeOf()
  const types = useOwnTypes()
  const [before, setBefore] = useState<Shown>('none')
  const rows = { failed: read.failed, settled: read.settled, shown: read.rows.length }
  const shown = shownOf({ before, list: state, rows, whole })
  if (shown !== before) setBefore(shown)
  const section = (
    <FirstAscentSection
      count={routes.length}
      detailOf={placeLine(routes)}
      failed={shown === 'failed'}
      gradeOf={gradeOf}
      loading={!read.settled}
      onAll={onAll}
      onOpen={onOpen}
      onRetry={() => {
        retry()
        read.retry()
      }}
      routes={read.rows}
      types={types}
    />
  )
  return {
    /** The logbook's placeholders stay until the section is known, so its invitation does not move. */
    pending: pendingOf({ before, list: state, logbook }),
    sections: shown === 'none' ? [] : [{ element: section, key: 'firstAscents' }],
  }
}
