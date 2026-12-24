import * as z from '#forms/zod'

/** What the native settings page writes of `users.updateSettings`. An absent field stays; `unitSystem: null` follows
 *  the language. The web app's schema builds on it. */
export const settingsArgs = z.object({
  contactLocale: z.optional(z.enum(['de', 'en'])),
  gradingScale: z.optional(z.enum(['FB', 'V'])),
  unitSystem: z.optional(z.nullable(z.enum(['metric', 'imperial']))),
})
