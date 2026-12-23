import { afterEach, describe, expect, it } from 'vitest'
import { setLocale } from '../paraglide/runtime'
import { blank, message, termsAgree } from './message'

afterEach(() => setLocale('en', { reload: false }))

describe('message', () => {
  it('reads the line of a catalogue key', () => {
    expect(message({ code: 'auth_codeLocked' })).toBe('Too many tries. Request a new code.')
  })

  it('shows the server text of a security refusal', () => {
    expect(message({ code: 'refused_for_security', message: 'Not from here.' })).toBe('Not from here.')
  })

  it('names the update for both version refusals', () => {
    for (const code of ['app_update_required', 'api_version_retired']) {
      expect(message({ code })).toBe('Update grnyte to continue')
    }
  })

  it('names the address when the server could not read it', () => {
    expect(message({ code: 'invalid_request', field: 'email' })).toBe('Enter a valid email address')
  })

  it('falls back to the generic line for a code without one', () => {
    for (const code of ['invalid_request', 'toString', '__proto__']) {
      expect(message({ code })).toBe('Something went wrong, please try again')
    }
  })
})

it('words everything in the language of the moment, not the one the app started in', () => {
  setLocale('de', { reload: false })

  expect(message({ code: 'auth_codeLocked' })).toBe('Zu viele Versuche. Fordere einen neuen Code an.')
  expect(message({ code: 'app_update_required' })).toBe('Aktualisiere grnyte, um weiterzumachen')
  expect(message({ code: 'invalid_request' })).toBe('Etwas ist schiefgelaufen, bitte versuche es erneut')
  expect(termsAgree()).toBe('Wenn du fortfährst, akzeptierst du grnytes {terms} & {privacy}.')
})

describe('blank', () => {
  it('refuses the first empty field in the words of the web forms', () => {
    expect(message(blank({ email: ' ', password: '' })!)).toBe('Enter a valid email address')
    expect(blank({ email: 'a@example.com', password: '' })).toEqual({ code: 'form_required', field: 'password' })
    expect(blank({ email: 'a@example.com', password: 'hunter12' })).toBeUndefined()
  })

  it('names the length a username must have', () => {
    expect(message({ code: 'form_charsMin', field: 'username', params: { count: 3 } })).toBe(
      'Must be at least 3 characters',
    )
    expect(message({ code: 'form_charsMax', params: { count: 1 } })).toBe('Must be at most 1 character')
  })
})
