import { usernameSchema } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { type Locale } from '$lib/paraglide/runtime'
import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { settingsArgs } from '@grnyte/shared/entities/membership/user/schema'

export type { GradingScale }
export type UnitSystem = 'imperial' | 'metric'

export interface User {
  id: number
  username: string
  userSettings: undefined | UserSettings
}

/** A user surfaced by search: the display name plus the regions it shares with
 *  the searcher (for a region breadcrumb). */
export interface UserListItem extends UserRef {
  regionFks: number[]
}

/** A user reduced to what naming and linking to one needs: the profile header, a
 *  `!users:id!` token, an event row that is about a person. */
export interface UserRef {
  id: number
  username: string
}

export interface UserSettings {
  /** The language grnyte writes to the account in. Optional like the push switches below. */
  contactLocale?: Locale
  gradingScale: GradingScale
  /**
   * The four push switches. They govern push only: the inbox and the feed ignore them.
   *
   * Optional because not every carrier of this type loads them. The `/f/<id>` share page serves a
   * deliberately minimised settings payload (it renders a grade and a temperature and nothing
   * else), and push preferences have no business travelling to a page an anonymous visitor can
   * open. Only the settings screen reads them, and it defaults each to the column's own default.
   */
  notifyAscents?: boolean
  notifyComments?: boolean
  notifyCommunity?: boolean
  notifyDirected?: boolean
  notifyGuidebookEdits?: boolean
  notifyReactions?: boolean
  /** Explicit metric/imperial override; null follows the runtime locale. */
  unitSystem: null | UnitSystem
}

export const updateUsernameSchema = z.object({ username: usernameSchema })

// `contactLocale` is written from EXPLICIT picks only (the settings email and notification language row), never from an
// auto-detected browser language: one visit on a colleague's German laptop must not silently switch which language we
// mail somebody in.
export const userSettingsSchema = z.object({
  ...settingsArgs.shape,
  // The six push switches. They govern push and nothing else: what lands in the inbox and what
  // lands in the feed is not affected by any of them.
  notifyAscents: z.optional(z.boolean()),
  notifyComments: z.optional(z.boolean()),
  notifyCommunity: z.optional(z.boolean()),
  notifyDirected: z.optional(z.boolean()),
  notifyGuidebookEdits: z.optional(z.boolean()),
  notifyReactions: z.optional(z.boolean()),
})
