import { FILE_SQL } from '../../media/files'
import { missing } from '../../sync/read/missing'

/** The photos and videos of a route and of its ascents, newest first. Takes the route twice. */
export const ROUTE_FILES_SQL = `${FILE_SQL}
  where f.route_fk = ? or f.ascent_fk in (select nid from ascents where route_fk = ?)
  order by f.created_at desc, f.id`

interface MediaRead extends Omit<Parameters<typeof missing>[0], 'synced'> {
  count: number
  /** The first read of a device that has everything: a heading would flash where there are no files. */
  quiet: boolean
  /** The files and everybody's ascents have arrived. */
  synced: boolean
}

/** What the section shows. A part of the files must not look like all of them. */
export function mediaState({ count, quiet, ...read }: MediaRead) {
  const why = missing(read)
  if (why === 'gone') return count > 0 ? 'files' : 'hidden'
  return why === 'loading' && quiet ? 'hidden' : why
}
