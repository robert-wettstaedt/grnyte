import * as z from '$lib/components/forms/validation/zod'
import { boundedDegrees } from '@grnyte/shared/forms/fields'
import { formError as sharedFormError } from '@grnyte/shared/forms/formError'
import type { AuthError } from '@supabase/supabase-js'

export { normalizePassword, passwordSchema, usernameSchema } from '@grnyte/shared/forms/account'

type MessageKey = keyof Messages
// Derive paraglide's per-message key + param types so server-side error payloads stay type-safe.
type Messages = (typeof import('$lib/paraglide/messages'))['m']
type ParamsOf<K extends MessageKey> = Parameters<Messages[K]>[0]

declare const brand: unique symbol

/**
 * A message the client resolves through paraglide. Assignable to `string` but not the reverse, so a
 * slot that promises translation cannot take a raw English sentence. Same shape as {@link DisplayName}.
 */
export type FormMessage = string & { readonly [brand]: 'formMessage' }

/** Build a locale-agnostic zod error payload that FormHint resolves via paraglide `m[key](params)`. */
export function formError<K extends MessageKey>(
  key: K,
  ...params: keyof ParamsOf<K> extends never ? [] : [params: ParamsOf<K>]
): FormMessage {
  return sharedFormError(key, params[0]) as FormMessage
}

/** Supabase's stable error codes mapped onto our copy. Everything else gets the generic key. */
const authErrorKeys = {
  email_address_invalid: 'auth_emailInvalid',
  email_exists: 'auth_emailTaken',
  email_not_confirmed: 'auth_emailNotConfirmed',
  invalid_credentials: 'auth_invalidCredentials',
  otp_expired: 'auth_resetLinkInvalid',
  over_email_send_rate_limit: 'auth_rateLimited',
  over_request_rate_limit: 'auth_rateLimited',
  // Supabase's "Secure password change" refuses a session older than 24 h; the emailed link is fresh.
  reauthentication_needed: 'auth_reauthNeeded',
  same_password: 'auth_passwordSame',
  user_already_exists: 'auth_emailTaken',
  validation_failed: 'auth_emailInvalid',
  weak_password: 'auth_passwordWeak',
} as const satisfies Record<string, MessageKey>

/**
 * Turn a Supabase auth failure into a `formError` payload. Supabase only speaks English, so its
 * `message` cannot go in front of a user; its `code` is the stable part and the only thing worth
 * mapping. The unmapped tail is mostly infrastructure trouble (mailer down, provider outage) that
 * reads the same to the user whatever we call it, so it collapses into one generic message.
 */
export function authError(error: AuthError): FormMessage {
  return formError(authErrorKeys[error.code as keyof typeof authErrorKeys] ?? 'auth_unexpectedError')
}

/** The display name of an entity a user creates (area, region, ...). Trimmed, and long enough
 *  to be recognisable in a list. */
export const nameSchema = z
  .string({ error: formError('form_required') })
  .check(z.trim(), z.minLength(3, { error: formError('form_charsMin', { count: 3 }) }))

/** A mailed code and the address it was sent to. */
export const mailedCodeSchema = z.object({
  code: z.string({ error: formError('form_required') }),
  email: z.email({ error: formError('form_required') }),
})

export const rowId = z.union([z.int(), z.uuid()])
/** A create's device uuid; tabs from before the device ids send none. */
export const deviceUuid = z.optional(z.uuid())

const stringToNumber = z.codec(
  z.string({ error: formError('form_required') }).check(z.regex(z.regexes.number, formError('form_numInvalid'))),
  z.number(),
  {
    decode: (str) => Number.parseFloat(str),
    encode: (num) => num.toString(),
  },
)

/**
 * A user-authored text field as it should be STORED: the text, or NULL when there is nothing
 * in it.
 *
 * Trimmed rather than length-checked, because the two sources disagree about empty. A plain
 * input submits an empty string, while the markdown editor reserialises an emptied document
 * with a trailing newline, which is not empty. Store both as NULL so `description IS NULL`
 * means "not set" and no reader has to know about a second empty. See `changed` in
 * event.server.ts, which normalises the same two shapes on the way into the feed.
 */
export const blank = (value: string): null | string => (value.trim().length === 0 ? null : value)

/** A required decimal-degree coordinate field. */
export const coordinate = (limit: number) => z.pipe(stringToNumber, boundedDegrees(limit))
