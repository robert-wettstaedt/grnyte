import { describe, expect, it } from 'vitest'
import { blank, fill, message } from './message'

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

  it('falls back to the generic line for a code without one, and for an entry it cannot word', () => {
    for (const code of ['invalid_request', 'ascents_deleteConfirm', 'toString']) {
      expect(message({ code })).toBe('Something went wrong, please try again')
    }
  })
})

describe('fill', () => {
  it('puts params into their places and leaves an unknown place as it is', () => {
    expect(fill('We sent a code to {email}, {other}.', { email: 'a@example.com' })).toBe(
      'We sent a code to a@example.com, {other}.',
    )
  })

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
