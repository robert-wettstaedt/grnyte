import { toAuthor } from '../../../ref/displayName'
import type { MediaFile, VideoReadiness } from './dto'

/** Structural input so both route files and nested ascent files map through it. */
interface FileRow {
  /** Present when the query `.related('author')`; cardinality-one → single row. */
  author?: null | { id: number; username: string }
  /** Present when the query `.related('bunnyStream')`; cardinality-one → single row. */
  bunnyStream?: null | { readiness?: null | VideoReadiness; source: null | string }
  bunnyStreamFk: null | string
  /** Nullable in the Zero row (DB default), never null in practice; coerced below. */
  createdAt: null | number
  /** Null once the uploader deleted their account. */
  createdBy: null | number
  height: null | number
  id: string
  path: string
  regionFk: number
  visibility: 'private' | 'public' | null
  width: null | number
}

/** `ascentCreatedBy` is deliberately NOT a parameter: it feeds permission checks, and an
 *  optional second param made `rows.map(toMediaFile)` silently pass the array INDEX as the
 *  owner (own-media grants leaked to whichever user's id matched a file's position). The
 *  ascent mapper stamps it onto the returned object instead. */
export function toMediaFile(row: FileRow): MediaFile {
  return {
    ascentCreatedBy: undefined,
    bunnyStreamFk: row.bunnyStreamFk ?? undefined,
    createdAt: row.createdAt ?? 0,
    height: row.height ?? undefined,
    id: row.id,
    path: row.path,
    readiness: row.bunnyStream?.readiness ?? undefined,
    regionFk: row.regionFk,
    source: row.bunnyStream?.source ?? undefined,
    uploader: toUploader(row),
    visibility: row.visibility ?? undefined,
    width: row.width ?? undefined,
  }
}

function toUploader(row: FileRow): MediaFile['uploader'] {
  if (row.createdBy === null || row.author != null) return toAuthor(row.createdBy, row.author?.username)
  return undefined
}
