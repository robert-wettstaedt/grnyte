import * as zod from 'zod/mini'

/** `zod/mini` with the locale it does not load itself: without it every message of zod's own reads "Invalid input".
 *  English for everyone, as the setting is global and one server answers all locales; copy goes through `formError()`. */
zod.config(zod.locales.en())

export * from 'zod/mini'
