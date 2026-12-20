import { formError, rowId } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import type { DisplayName } from '$lib/entities/ref/displayName'

export const moderationGround: ['unlawful', 'harassment', 'personal_data', 'impersonation', 'spam', 'terms_breach'] = [
  'unlawful',
  'harassment',
  'personal_data',
  'impersonation',
  'spam',
  'terms_breach',
]
export type ModerationGround = (typeof moderationGround)[number]

/** What a removal can be started on: the thing the admin picked, not everything it took with it. */
export const removableKind: ['area', 'block', 'route', 'topo', 'ascent', 'file', 'comment'] = [
  'area',
  'block',
  'route',
  'topo',
  'ascent',
  'file',
  'comment',
]
export type RemovableKind = (typeof removableKind)[number]

/** Topos and media are hard deleted, so nothing of theirs can come back on an Undo or a reversal. */
export const goneForGood = (kind: RemovableKind): boolean => kind === 'file' || kind === 'topo'

/** Who took a comment down, which decides what its placeholder says. */
export const commentRemover: ['author', 'admin'] = ['author', 'admin']
export type CommentRemover = (typeof commentRemover)[number]

/** The reference a member quotes in an appeal. */
export const decisionRef = (id: number): string => `D-${id}`

export interface RemovedItem {
  kind: RemovableKind
  name: DisplayName
}

export const REASON_MAX = 500

export const removalSchema = z.object({
  ground: z.enum(moderationGround, { error: formError('form_required') }),
  reason: z
    .string({ error: formError('form_required') })
    .check(
      z.trim(),
      z.minLength(1, { error: formError('form_required') }),
      z.maxLength(REASON_MAX, { error: formError('form_charsMax', { count: REASON_MAX }) }),
    ),
})

/** A delete's arguments: by uuid, which a queued create pairs with, or a moderator's removal by serial (never queued). */
export type Deletion<Row> = [row: Row & { uuid: string }] | [row: Row, removal: RemovalInput]

export type RemovalInput = z.output<typeof removalSchema>

export const removableIdArgs = z.object({ id: z.number(), removal: z.optional(removalSchema) })

/** An area, block, route or ascent delete, which may name a row made offline by its device uuid. */
export const removableRowArgs = z.extend(removableIdArgs, { id: rowId })

export const excerpt = (body: string) => (body.length > 80 ? `${body.slice(0, 79).trimEnd()}…` : body)

export const removalTargetSchema = z.object({ id: z.string().check(z.minLength(1)), kind: z.enum(removableKind) })

/** Without `decisionId` (the toast), the newest standing decision on the object. */
export const undoRemovalSchema = z.extend(removalTargetSchema, { decisionId: z.optional(z.int().check(z.positive())) })

export interface DecisionRow {
  actorName: string
  createdAt: number
  ground: ModerationGround
  id: number
  items: RemovedItem[]
  objectId: string
  objectType: RemovableKind
  reason: string
  regionName: string | undefined
  reversedAt: number | undefined
  reversedByName: string | undefined
}

export interface RemovalItem {
  body?: string
  byline?: string
  /** Where the page leaves for: the item for a container, what holds it for the rest. */
  home: string
  image?: string
  /** The parent a container's delete leaves for. */
  parentFk?: null | number
  title: string
}

export interface RemovalPreview {
  item: RemovalItem
  names: string[]
  others: number
}

export const decisionIdSchema = z.int().check(z.positive())

/** A region a moderator reviews; its own schema because `regionFkSchema` takes any number. */
export const moderationRegionSchema = z.object({ regionFk: z.int().check(z.positive()) })
