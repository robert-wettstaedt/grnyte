import { json } from '@grnyte/shared/powersync/rows'
import { FILE_SQL, type FileRow } from '../../media/files'
import { missing, type Read } from '../../sync/read/missing'
import { displayName } from '../../sync/refusal'
import { ASCENT_COLUMNS, filesByAscent, toAscent, type AscentRecord } from '../ascent'
import type { LogbookAscent } from './ascent'

export interface LogbookRecord extends AscentRecord {
  /** JSON, `null` while it is not on the device. */
  block: null | string
  route_grade_fk: null | number
  route_name: null | string
  route_nid: number
  route_rating: null | number
}

/** Every ascent of the account ?1 whose route is on the device. The block is no `left join`, which would read all blocks
 *  again for each ascent: five seconds for 3,000 of them. */
export const LOGBOOK_SQL = `select ${ASCENT_COLUMNS}, r.nid as route_nid, r.name as route_name,
    r.user_grade_fk as route_grade_fk, r.user_rating as route_rating,
    (select json_object('name', b.name, 'order', b."order",
        'area', (select ar.name from areas ar where ar.nid = b.area_fk))
      from blocks b where b.nid = r.block_fk) as block
  from ascents a join users u on u.nid = a.created_by join routes r on r.nid = a.route_fk
  where u.auth_user_fk = ?1`

/** The photos and videos of the same ascents, newest first, which is the order the viewer pages in. */
export const LOGBOOK_FILES_SQL = `${FILE_SQL}
  where f.ascent_fk in (select a.nid from ascents a join users u on u.nid = a.created_by
    join routes r on r.nid = a.route_fk where u.auth_user_fk = ?1)
  order by f.created_at desc, f.id`

export type LogbookState = 'empty' | 'failed' | 'loading' | 'notDownloaded' | 'rows'

type Block = { area: null | string; name: null | string; order: number }

/** Rows that are there show whatever else is missing, but not before their photos, which would make them grow. */
export function logbookState(read: {
  ascents: Read
  files: Read
  offline: boolean
  /** How many rows there are. */
  shown: number
  /** Whether both ascents and routes have arrived on the device. */
  synced: boolean
}): LogbookState {
  const { ascents, files, offline, shown, synced } = read
  if (shown > 0) return files.answered || files.failed ? 'rows' : 'loading'
  const why = missing({ ...ascents, offline, synced })
  return why === 'gone' ? 'empty' : why
}

export function toLogbook(records: readonly LogbookRecord[], files: readonly FileRow[]): LogbookAscent[] {
  const byAscent = filesByAscent(files)
  return records.map((record) => ({
    ...toAscent(record, byAscent.get(record.nid) ?? [], true),
    route: {
      gradeFk: record.route_grade_fk ?? undefined,
      id: record.route_nid,
      name: displayName(record.route_name),
      places: placesOf(record.block),
      rating: record.route_rating ?? undefined,
    },
  }))
}

function placesOf(text: null | string): string[] {
  const block = json<Block>(text)
  if (block == null) return []
  return [...(block.area == null ? [] : [displayName(block.area)]), displayName(block.name, block.order)]
}
