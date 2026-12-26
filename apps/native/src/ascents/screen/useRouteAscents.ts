import { splitAscents } from '@grnyte/shared/entities/logbook/ascent/list'
import { useQuery, useStatus } from '@powersync/react'
import { toMediaFile, type FileRow } from '../../media/files'
import { ASCENT_FILES_SQL, ASCENTS_SQL, toAscents, type AscentRecord } from '../ascent'
import { filterAscents, filterChoices, listState, type TypeFilter } from '../list/filter'

/** The grade its climbers give it, as the search and the web show it. */
const ROUTE_SQL = 'select name, user_grade_fk from routes where nid = ?'

/** A route's ascents, live from the device: the reader's own and the others', of the chosen type. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useRouteAscents(routeId: number, userId: number | undefined, filter: TypeFilter) {
  const status = useStatus()
  const synced = (name: string) => status.forStream({ name, parameters: null })?.subscription.hasSynced === true
  const route = useQuery<{ name: null | string; user_grade_fk: null | number }>(ROUTE_SQL, [routeId])
  const records = useQuery<AscentRecord>(ASCENTS_SQL, [routeId])
  const files = useQuery<FileRow>(ASCENT_FILES_SQL, [routeId]).data
  const all = toAscents(records.data, files, synced('members'))
  const shown = filterAscents(all, filter)
  return {
    ...splitAscents(shown, userId),
    all,
    choices: filterChoices(all),
    gradeFk: route.data[0]?.user_grade_fk ?? undefined,
    /** Every photo and video, whatever the filter shows, in the order the viewer pages in. */
    media: files.map(toMediaFile),
    name: route.data[0]?.name ?? undefined,
    shown,
    state: listState({
      activitySynced: synced('region_activity'),
      ascentsRead: !records.isLoading,
      guidebookSynced: synced('guidebook'),
      route: route.data[0],
      routeRead: !route.isLoading,
      shown: shown.length,
      userId,
    }),
  }
}
