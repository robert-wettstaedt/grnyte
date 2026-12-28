import { splitAscents } from '@grnyte/shared/entities/logbook/ascent/list'
import { useStatus } from '@powersync/react'
import { toMediaFile, type FileRow } from '../../media/files'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { ASCENT_FILES_SQL, ASCENTS_SQL, toAscents, type AscentRecord } from '../ascent'
import { filterAscents, filterChoices, listState, type TypeFilter } from '../list/filter'

/** The grade its climbers give it, as the search and the web show it. */
const ROUTE_SQL = 'select name, user_grade_fk from routes where nid = ?'

/** A route's ascents, live from the device: the reader's own and the others', of the chosen type. `whole` waits for all. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useRouteAscents(routeId: number, userId: number | undefined, filter: TypeFilter, whole = false) {
  const status = useStatus()
  const synced = (name: string) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true
  const [guidebookSynced, activitySynced] = [synced('guidebook'), synced('region_activity')]
  const route = useRead<{ name: null | string; user_grade_fk: null | number }>(ROUTE_SQL, [routeId], guidebookSynced)
  const records = useRead<AscentRecord>(ASCENTS_SQL, [routeId], activitySynced)
  const files = useRead<FileRow>(ASCENT_FILES_SQL, [routeId], activitySynced)
  const all = toAscents(records.data, files.data, synced('members'))
  const shown = filterAscents(all, filter)
  const state = listState({
    activitySynced,
    ascentsRead: records,
    guidebookSynced,
    offline: isOffline(status),
    route: route.data[0],
    routeRead: route,
    shown: shown.length,
    userId,
    whole,
  })
  return {
    ...splitAscents(shown, userId),
    all,
    choices: filterChoices(all),
    gradeFk: route.data[0]?.user_grade_fk ?? undefined,
    /** Every photo and video, whatever the filter shows, in the order the viewer pages in. */
    media: files.data.map(toMediaFile),
    name: route.data[0]?.name ?? undefined,
    retry: () => {
      route.retry()
      records.retry()
      files.retry()
    },
    /** There is no route to name, and none is on its way. */
    routeMissing: route.data[0] == null && state !== 'loading',
    shown,
    state,
  }
}
