import { ms } from '@grnyte/shared/powersync/rows'
import { m } from '../paraglide/messages'

export interface FileRow {
  ascent_fk: null | number
  bunny_stream_fk: null | string
  created_at: string
  created_by: null | number
  height: null | number
  id: string
  path: string
  readiness: null | string
  source: null | string
  username: null | string
  width: null | number
}

/** A photo, or a video when it has a `guid`: a video's `path` is empty, its bytes are at the video host. */
export interface MediaFile {
  /** Width over height of the photo; a video's is not stored. */
  aspect: number | undefined
  createdAt: number
  guid: string | undefined
  id: string
  /** Hangs on an ascent, so its uploader is the climber. */
  ofAscent: boolean
  path: string
  /** Of the original photo. */
  pixels: number | undefined
  readiness: string | undefined
  /** Where a video was taken from, as entered. */
  source: string | undefined
  uploader: string | undefined
}

/** Every file with its video and uploader; the caller adds the `where` and the order. The uploader is no `left join`:
 *  SQLite uses no index of a synced table behind one, except for its `id`. */
export const FILE_SQL = `select f.id, f.path, f.width, f.height, f.created_at, f.created_by, f.ascent_fk,
  f.bunny_stream_fk, s.readiness, s.source, (select u.username from users u where u.nid = f.created_by) as username
  from files f
  left join bunny_streams s on s.id = f.bunny_stream_fk`

export const toMediaFile = (row: FileRow): MediaFile => ({
  aspect: row.width && row.height ? row.width / row.height : undefined,
  createdAt: ms(row.created_at) ?? 0,
  guid: row.bunny_stream_fk ?? undefined,
  id: row.id,
  ofAscent: row.ascent_fk != null,
  path: row.path,
  pixels: row.width && row.height ? row.width * row.height : undefined,
  readiness: row.readiness ?? undefined,
  source: row.source ?? undefined,
  // An uploader who deleted their account; a row still on its way names nobody yet.
  uploader: row.created_by == null ? m.profile_deleted() : (row.username ?? undefined),
})
