import { m } from '../paraglide/messages'
import type { Refusal } from './api'

export const APP_NAME = 'grnyte'

/** Refusals whose code is not a catalogue key, by code or by `code:field`. */
const LINES: Record<string, () => string> = {
  api_version_retired: m.appUpdate_requiredTitle,
  app_update_required: m.appUpdate_requiredTitle,
  'invalid_request:email': m.auth_emailInvalid,
}

/** The first empty field's refusal, as the web's forms word it, so a press on the button always answers. */
export function blank(fields: Record<string, string>): Refusal | undefined {
  const field = Object.keys(fields).find((name) => fields[name].trim() === '')
  if (field == null) return undefined
  return { code: field === 'email' ? 'auth_emailInvalid' : 'form_required', field }
}

/** Every key is `domain_name`. This keeps out what any object has, such as `toString` and `__proto__`. */
const KEY = /^[a-z]\w*_/i

export const isMessage = (code: string): code is keyof typeof m => KEY.test(code) && code in m

/** What a refusal says on screen. */
export function message({ code, field, message: text, params }: Refusal): string {
  // Only `refused_for_security` carries a text of its own.
  if (text != null) return text
  if (!KEY.test(code)) return m.auth_unexpectedError()
  const key = isMessage(code) ? code : 'auth_unexpectedError'
  const line = (LINES[`${code}:${field}`] ?? LINES[code] ?? m[key]) as (params: Refusal['params']) => string
  return line(params)
}

/** The sign-in screens' terms notice, as the web composes it. `TermsLine` fills the places with its links. */
export const termsAgree = () => `${m.auth_termsAgree({ name: APP_NAME })} {terms} & {privacy}.`

/** The profile step's terms notice, for `TermsLine` too. */
export const profileTerms = () => m.auth_profileTerms({ privacy: '{privacy}', terms: '{terms}' })
