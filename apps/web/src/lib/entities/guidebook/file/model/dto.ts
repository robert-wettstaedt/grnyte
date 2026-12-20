import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import type { AscentType } from '$lib/entities/logbook/ascent/model/dto'
import { removalSchema } from '$lib/entities/moderation/moderation/model/dto'
import type { Author } from '$lib/entities/ref/displayName'
import { fileEntityTypes } from '../upload/upload'

/** Whether a video can be played yet. Monotonic: `ready` is a one-way door. See CONTEXT.md. */
export const videoReadiness: ['pending', 'ready', 'failed'] = ['pending', 'ready', 'failed']
/** What a video host can say about one video: a readiness, or that it has no record of it. Here
 *  rather than beside the provider, so a client-reachable module can name it. */
export type HostAnswer = 'gone' | VideoReadiness

/**
 * A displayable media file. Discriminate on `bunnyStreamFk` before treating
 * `path` as a storage location: video rows have `path === ''` and their bytes
 * live at Bunny Stream under that GUID.
 */
export interface MediaFile {
  /** Set when the file hangs on an ascent (stamped by the ascent mapper): lets thumbnails
   *  badge the climber and the viewer caption/detail-sheet the ascent it belongs to. */
  ascent?: {
    dateTime: number | undefined
    gradeFk: number | undefined
    humidity: number | undefined
    id: number
    notes: string
    rating: number | undefined
    temperature: number | undefined
    type: AscentType
  }
  /** The owning ascent's creator when the file hangs on an ascent; lets the client
   *  mirror the own-ascent-media RLS grants (see entities/guidebook/file/model/permissions.ts). */
  ascentCreatedBy: number | undefined
  /** Bunny Stream video GUID; `undefined` means the row is an image. */
  bunnyStreamFk: string | undefined
  /** Epoch millis of upload; the media grid sorts by this. */
  createdAt: number
  height: number | undefined
  id: string
  path: string
  /** Whether the video can be played yet. `undefined` for an image, or when the query omitted the
   *  relation, and an absent value reads as ready. */
  readiness: undefined | VideoReadiness
  /** Region the file lives in; drives the viewer's edit/delete permission checks. */
  regionFk: number
  /** The route this file belongs to (directly, or via its ascent). Populated by the
   *  `/f/<id>` share page so the viewer caption can show route name/grade/rating out of
   *  context; unset (and unrendered) in the in-app viewer, which already has that context. */
  route?: {
    gradeFk: number | undefined
    id: number
    name: string
    rating: number | undefined
  }
  /** Origin URL of a Bunny video (credited in the viewer); `undefined` otherwise. */
  source: string | undefined
  /** Who uploaded the file (`createdBy` → users); `undefined` if the query omits the relation. */
  uploader: Author | undefined
  /** Private unless EXPLICITLY 'public': `undefined`/NULL (the default on every row) is private. */
  visibility: 'private' | 'public' | undefined
  /** EXIF-oriented pixel size of the original image; aspect ratio only. */
  width: number | undefined
}

export type VideoReadiness = (typeof videoReadiness)[number]

/**
 * Which word a file is: the one test, so the sentence a removal STORES and the sentence a feed
 * card SAYS can never disagree about the same row.
 */
export function mediaWord(file: { bunnyStreamFk: null | string | undefined }): 'photo' | 'video' {
  return file.bunnyStreamFk == null ? 'photo' : 'video'
}

/**
 * A credit URL. The scheme filter is the point: a bare `z.url()` takes `javascript:` and `data:`,
 * and this value ends up in an `href`. The client gate lives in a component, so a direct command
 * call would otherwise walk straight past it.
 */
export const sourceUrl = z
  .url({ error: formError('form_urlInvalid'), protocol: /^https?$/ })
  .check(z.maxLength(500, { error: formError('form_charsMax', { count: 500 }) }))

export const fileIdSchema = z.string().check(z.minLength(1))

export const fileVisibilitySchema = z.object({
  fileId: fileIdSchema,
  visibility: z.enum(['public', 'private']),
})

export const videoSourceSchema = z.object({ fileId: fileIdSchema, source: z.nullable(sourceUrl) })

export const deleteFileSchema = z.object({ id: fileIdSchema })

/** The `/f` command keeps the plain schema, since it cannot record a removal. */
export const removeFileSchema = z.extend(deleteFileSchema, { removal: z.optional(removalSchema) })

export type FileVisibility = z.output<typeof fileVisibilitySchema>['visibility']

export const finalizeImageSchema = z.object({
  entityId: z.number(),
  entityType: z.enum(fileEntityTypes),
  /** Path within the staging bucket the browser uploaded to (see `stagingPath`). */
  stagingPath: z.string().check(z.minLength(1)),
})

export const finalizeVideoSchema = z.object({
  entityId: z.number(),
  entityType: z.enum(fileEntityTypes),
  /** Where the clip was grabbed from (route uploads only), credited on the route page. */
  source: z.optional(sourceUrl),
  /** Ownership proof minted by `createBunnyVideo` alongside the GUID. */
  token: z.string(),
  /** Bunny video GUID: doubles as the `bunnyStreams` row id. */
  videoId: z.uuid(),
})
