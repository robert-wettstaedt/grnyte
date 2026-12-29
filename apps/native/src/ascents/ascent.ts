import { ms } from '@grnyte/shared/powersync/rows'
import { ASCENT_STATUS_COLORS } from '@grnyte/shared/theme/colors'
import { FILE_SQL, toMediaFile, type FileRow, type MediaFile } from '../media/files'
import type { AscentType } from './types'

/** One ascent as a row draws it: the climber's take on a route and what they attached. */
export interface Ascent {
  /** `undefined`: their name has not arrived yet. `null`: it never will, they left the region. */
  climber: null | string | undefined
  createdAt: number | undefined
  // fallow-ignore-next-line code-duplication -- the PWA's row type has its own media type and name rule
  createdBy: number
  /** The day, as UTC midnight. */
  dateTime: number | undefined
  files: MediaFile[]
  gradeFk: number | undefined
  humidity: number | undefined
  /** Negative while it waits to upload: nothing may link to it. */
  id: number
  notes: string
  pending: boolean
  rating: number | undefined
  regionFk: number
  temperature: number | undefined
  type: AscentType
  /** Stays the same when the server's copy replaces a waiting row. */
  uuid: string
}

export interface AscentRecord {
  created_at: null | string
  created_by: number
  date_time: null | string
  grade_fk: null | number
  humidity: null | number
  id: string
  nid: number
  notes: null | string
  pending: null | number
  rating: null | number
  region_fk: number
  temperature: null | number
  type: string
  username: null | string
}

/** An {@link AscentRecord} with its files, `FileRow`s as JSON, newest first. */
export interface RouteAscentRecord extends AscentRecord {
  files: string
}

/** An {@link AscentRecord} of the ascent `a` and its climber `u`. */
export const ASCENT_COLUMNS = `a.id, a.nid, a.created_at, a.created_by, a.date_time, a.grade_fk, a.humidity, a.notes, a.pending,
  a.rating, a.region_fk, a.temperature, a.type, u.username`

/** Every ascent of route ?1 with its climber's name and its files: read apart, a deleted one's photos could go before it. */
export const ASCENTS_SQL = `select ${ASCENT_COLUMNS},
  (select json_group_array(json_object('id', f.id, 'path', f.path, 'width', f.width, 'height', f.height,
      'created_at', f.created_at, 'created_by', f.created_by, 'ascent_fk', f.ascent_fk,
      'bunny_stream_fk', f.bunny_stream_fk, 'readiness', f.readiness, 'source', f.source, 'username', f.username))
    from (${FILE_SQL} where f.ascent_fk = a.nid order by f.created_at desc, f.id) f) as files
  from ascents a left join users u on u.nid = a.created_by
  where a.route_fk = ?`

/** The route an ascent belongs to. */
export const ASCENT_ROUTE_SQL = 'select route_fk from ascents where nid = ?'

const given = <T>(value: null | T | undefined) => value ?? undefined
export const isType = (type: string): type is AscentType => type in ASCENT_STATUS_COLORS

/** The files of each ascent, by its number and in the order given. */
export function filesByAscent(files: readonly FileRow[]): Map<null | number, MediaFile[]> {
  const byAscent = new Map<null | number, MediaFile[]>()
  for (const file of files) {
    const held = byAscent.get(file.ascent_fk)
    if (held == null) byAscent.set(file.ascent_fk, [toMediaFile(file)])
    else held.push(toMediaFile(file))
  }
  return byAscent
}

/** `membersSynced`: every person the device may hold has arrived, so a name that is missing now never comes. */
export const toAscent = (record: AscentRecord, files: MediaFile[], membersSynced: boolean): Ascent => ({
  climber: record.username ?? (membersSynced ? null : undefined),
  createdAt: given(ms(record.created_at)),
  createdBy: record.created_by,
  dateTime: given(ms(record.date_time)),
  files,
  gradeFk: given(record.grade_fk),
  humidity: given(record.humidity),
  id: record.nid,
  notes: record.notes?.trim() ?? '',
  pending: record.pending === 1,
  rating: given(record.rating),
  regionFk: record.region_fk,
  temperature: given(record.temperature),
  // A type a later version adds reads as a try, so that the row still shows.
  type: isType(record.type) ? record.type : 'attempt',
  uuid: record.id,
})

export const toAscents = (records: readonly RouteAscentRecord[], membersSynced: boolean): Ascent[] =>
  records.map((record) => toAscent(record, (JSON.parse(record.files) as FileRow[]).map(toMediaFile), membersSynced))
