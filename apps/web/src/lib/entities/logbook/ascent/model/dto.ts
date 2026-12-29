import type * as z from '$lib/components/forms/validation/zod'
import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { ascentActionSchema } from '@grnyte/shared/entities/logbook/ascent/schema'

/** Full ascent shape for the edit form. */
export interface AscentDetail extends Omit<RouteAscent, 'authorName' | 'createdAt'> {
  routeFk: number
}

/** Field shape the shared add/edit-ascent form binds to, `id` is set only when editing. */
export type AscentFormInput = z.input<typeof ascentActionSchema>

export type AscentFormValue = z.output<typeof ascentActionSchema>

export type AscentType = 'attempt' | 'flash' | 'redpoint' | 'repeat'

/** One ascent of a route: the climber's take on it and any attached media. */
export interface RouteAscent {
  /** The climber's username; empty while the author row hasn't synced. */
  authorName: string
  createdAt: number | undefined
  createdBy: number
  /** Epoch millis (Zero maps the pg `date` column to a number). */
  dateTime: number | undefined
  files: MediaFile[]
  gradeFk: number | undefined
  humidity: number | undefined
  /** Negative for a row logged on the device and not uploaded: nothing may link to it. */
  id: number
  notes: string
  /** Logged or edited on this device and not uploaded yet. */
  pending: boolean
  rating: number | undefined
  regionFk: number
  temperature: number | undefined
  type: AscentType
  /** Made on the device that logged it; stays the same when the server's copy replaces a pending row. */
  uuid: string
}

/** Minimal ascent shape used to derive a user's ascent status per route. */
export interface UserAscent {
  routeFk: number
  type: AscentType
}

/** A user's ascent enriched with its route's name and community grade: the
 *  profile page's sessions, stats and grade histogram all derive from these. */
export interface UserAscentDetail extends RouteAscent {
  /** The route's area name, for the logbook row's location breadcrumb. */
  areaName?: DisplayName
  /** The route's block name (auto-numbered fallback applied), for the breadcrumb. */
  blockName?: DisplayName
  routeFk: number
  /** The route's community grade (`userGradeFk`): what the grade histogram buckets by. */
  routeGradeFk: number | undefined
  routeName: string
}
