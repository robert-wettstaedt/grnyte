import en from '@grnyte/shared/messages/en'
import type { Refusal } from './api'

export const APP_NAME = 'grnyte'

/** Refusals whose code is not a catalogue key, by code or by `code:field`. */
const LINES: Record<string, string> = {
  api_version_retired: en.appUpdate_requiredTitle,
  app_update_required: en.appUpdate_requiredTitle,
  'invalid_request:email': en.auth_emailInvalid,
}

/** The first empty field's refusal, as the web's forms word it, so a press on the button always answers. */
export function blank(fields: Record<string, string>): Refusal | undefined {
  const field = Object.keys(fields).find((name) => fields[name].trim() === '')
  if (field == null) return undefined
  return { code: field === 'email' ? 'auth_emailInvalid' : 'form_required', field }
}

/** `text` with each `{name}` replaced by its param. */
export function fill(text: string, params: Record<string, unknown> = {}): string {
  return text.replace(/\{(\w+)\}/g, (place, name: string) => (name in params ? String(params[name]) : place))
}

/** What a refusal says on screen. English until the language runtime lands (#1301). */
export function message({ code, field, message: text, params }: Refusal): string {
  // Only `refused_for_security` carries a text of its own.
  if (text != null) return text
  const line =
    LINES[`${code}:${field}`] ??
    LINES[code] ??
    (Object.hasOwn(en, code) ? (en as Record<string, unknown>)[code] : undefined)
  const worded = typeof line === 'string' ? line : counted(line, params?.count)
  return fill(worded ?? en.auth_unexpectedError, params)
}

// shortcut: English one/other of a `count` only, replaced by the language runtime (#1301).
function counted(line: unknown, count: unknown): string | undefined {
  const [{ match } = { match: undefined }] = (Array.isArray(line) ? line : []) as { match?: Record<string, string> }[]
  return match?.[`countPlural=${count === 1 ? 'one' : 'other'}`]
}

/** The sign-in screens' terms notice, as the web composes it. */
export const TERMS_AGREE = `${fill(en.auth_termsAgree, { name: APP_NAME })} {terms} & {privacy}.`
