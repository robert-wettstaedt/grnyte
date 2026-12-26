import * as z from '$lib/components/forms/validation/zod'

/** What the feed's segmented control filters on: ascents versus every other kind of edit. */
export type EventCategory = 'ascent' | 'update'

/** The user whose contributions `userContributionCount` counts. */
export const contributorSchema = z.number()
