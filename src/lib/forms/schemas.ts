import * as z from '$lib/forms/zod'
import type { AuthError } from '@supabase/supabase-js'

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
  return JSON.stringify({ message: key, params: params[0] }) as FormMessage
}

/** The message key a {@link formError} payload carries, or undefined for any other text. */
export function formErrorKey(message: unknown): string | undefined {
  if (typeof message !== 'string') return undefined
  try {
    const key = (JSON.parse(message) as null | { message?: unknown })?.message
    return typeof key === 'string' ? key : undefined
  } catch {
    return undefined
  }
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

/**
 * A display name. The character set is the one an `@mention` token can carry, so a username is
 * always writable as a mention. Uniqueness is deliberately NOT global: usernames are display-only
 * (profiles are keyed by id, mentions store ids), and a global check would deny a name over a
 * collision the two users could never see, while leaking that the name exists in a private region.
 * Callers that have a region scope check for collisions there instead.
 */
export const usernameSchema = z
  .string({ error: formError('form_required') })
  .check(
    z.trim(),
    z.minLength(3, { error: formError('form_charsMin', { count: 3 }) }),
    z.maxLength(39, { error: formError('form_charsMax', { count: 39 }) }),
    z.regex(/^[\da-zA-Z][-\da-zA-Z_]*$/, { error: formError('auth_usernameInvalid') }),
  )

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

/** The one form a password is stored and compared in. */
export const normalizePassword = (password: string): string => password.normalize('NFC')

const noSurroundingSpace = (password: string) => !/^\s|\s$/.test(password)
// GoTrue's bcrypt reads only the first 72 bytes.
const within72Bytes = (password: string) => new TextEncoder().encode(password).length <= 72

/** A new password: surrounding whitespace refused (never trimmed), then NFC, then the length rules. */
export const passwordSchema = z.pipe(
  z.pipe(
    z
      .string({ error: formError('form_required') })
      .check(z.refine(noSurroundingSpace, { error: formError('auth_passwordSpaces') })),
    z.transform(normalizePassword),
  ),
  z
    .string()
    .check(
      z.minLength(8, { error: formError('auth_passwordTooShort') }),
      z.refine(within72Bytes, { error: formError('auth_passwordTooLong') }),
    ),
)

/** `stringToInt`, with the message a particular field wants when the value is missing or not a
 *  number. "Enter a valid number" is wrong under a `<select>`, where nothing can be entered. */
export function intFromString(invalid: string, required = invalid) {
  return z.codec(z.string({ error: required }).check(z.regex(z.regexes.integer, invalid)), z.int(), {
    decode: (str) => Number.parseInt(str, 10),
    encode: (num) => num.toString(),
  })
}

export const stringToInt = intFromString(formError('form_numInvalid'), formError('form_required'))

/** A row named by its serial, or by the device uuid it was made under offline. Form-encoded, then as a number. */
export const rowIdFromString = z.union([stringToInt, z.uuid()])
export const rowId = z.union([z.int(), z.uuid()])
/** A create's device uuid; tabs from before the device ids send none. */
export const deviceUuid = z.optional(z.uuid())

export const stringToIntOptional = z.codec(
  z.optional(
    z.union([
      z.literal(''),
      z.string({ error: formError('form_required') }).check(z.regex(z.regexes.integer, formError('form_numInvalid'))),
    ]),
  ),
  z.optional(z.int()),
  {
    decode: (str) => (str == null || str === '' ? undefined : Number.parseInt(str, 10)),
    encode: (num) => (num == null ? '' : num.toString()),
  },
)

const stringToNumber = z.codec(
  z.string({ error: formError('form_required') }).check(z.regex(z.regexes.number, formError('form_numInvalid'))),
  z.number(),
  {
    decode: (str) => Number.parseFloat(str),
    encode: (num) => num.toString(),
  },
)

export const stringToNumberOptional = z.codec(
  z.optional(
    z.union([
      z.literal(''),
      z.string({ error: formError('form_required') }).check(z.regex(z.regexes.number, formError('form_numInvalid'))),
    ]),
  ),
  z.optional(z.number()),
  {
    decode: (str) => (str == null || str === '' ? undefined : Number.parseFloat(str)),
    encode: (num) => (num == null ? '' : num.toString()),
  },
)

/**
 * Decimal degrees bounded to ±`limit` (90 for latitude, 180 for longitude).
 *
 * Exported rather than private because the undo snapshots need the bound WITHOUT the string codec
 * `coordinate` wraps it in: they carry real numbers, having been JSON round-tripped instead of
 * submitted as form fields. `geolocations` has no CHECK constraint, so this is the only thing
 * between a hand-built snapshot and a pin at lat 999 dragging every map that fits its markers.
 * One definition, so a new coordinate path is a missing import rather than a silent gap.
 */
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

export const boundedDegrees = (limit: number) =>
  z
    .number()
    .check(
      z.gte(-limit, { error: formError('form_numInvalid') }),
      z.lte(limit, { error: formError('form_numInvalid') }),
    )

/** A required decimal-degree coordinate field. */
export const coordinate = (limit: number) => z.pipe(stringToNumber, boundedDegrees(limit))

/** Like `coordinate`, but the field may be omitted (empty string → undefined). */
export const optionalCoordinate = (limit: number) => z.pipe(stringToNumberOptional, z.optional(boundedDegrees(limit)))
