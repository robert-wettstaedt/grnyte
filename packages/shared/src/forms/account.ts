import { formError } from '#forms/formError'
import * as z from '#forms/zod'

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
