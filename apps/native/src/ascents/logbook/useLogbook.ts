// fallow-ignore-file unused-file -- the list on the profile page is the next step (#1812)
import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { useStatus } from '@powersync/react'
import { useMemo } from 'react'
import { toMediaFile, type FileRow } from '../../media/files'
import { stateOf } from '../../profile/numbers'
import { useSignedIn } from '../../sync/collections'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { LOGBOOK_FILES_SQL, LOGBOOK_SQL, logbookState, toLogbook, type LogbookRecord } from './logbook'

/** A sync writes to these tables many times without changing a row: the same ones draw nothing again. */
const SAME_ROWS = { compareBy: (row: object) => JSON.stringify(row), keyBy: ({ id }: { id: string }) => id }

/** The signed-in person's ascents by day, live from the device. */
export function useLogbook() {
  const { account } = useSignedIn()
  const status = useStatus()
  const synced = stateOf(status) === 'known'
  const ascents = useRead<LogbookRecord>(LOGBOOK_SQL, [account], synced, SAME_ROWS)
  // Always `true`: a read that starts again has no answer for a moment, and the rows would give way to placeholders.
  const files = useRead<FileRow>(LOGBOOK_FILES_SQL, [account], true, SAME_ROWS)
  // By hand, as the compiler does not hold it.
  const days = useMemo(() => groupByDay(toLogbook(ascents.data, files.data)), [ascents.data, files.data])
  return {
    days,
    /** Every photo and video, in the order the viewer pages in. */
    media: files.data.map(toMediaFile),
    retry: () => {
      ascents.retry()
      files.retry()
    },
    state: logbookState({ ascents, files, offline: isOffline(status), shown: days.length, synced }),
  }
}
