import { afterEach, describe, expect, it, vi } from 'vitest'
import { m } from '../paraglide/messages'
import { setLocale } from '../paraglide/runtime'
import { followSystem } from './locale'

/** The languages of the phone, best first. */
const phone = vi.hoisted(() => ({ languages: ['en'] }))
vi.mock('expo-localization', () => ({ getLocales: () => phone.languages.map((languageCode) => ({ languageCode })) }))

afterEach(() => setLocale('en', { reload: false }))

describe('followSystem', () => {
  it.each([
    [['de'], 'de', 'Erneut versuchen'],
    [['en', 'de'], 'en', 'Retry'],
    // As the web app and both systems do: the first language grnyte ships, not only the first one.
    [['fr', 'de'], 'de', 'Erneut versuchen'],
    [['fr'], 'en', 'Retry'],
    [[], 'en', 'Retry'],
  ])('with a phone in %j the app speaks %s', (languages, locale, retry) => {
    phone.languages = languages
    expect(followSystem()).toBe(locale)
    expect(m.common_retry()).toBe(retry)
  })

  it('follows a change while the app runs', () => {
    phone.languages = ['de']
    followSystem()
    phone.languages = ['en']
    followSystem()
    expect(m.common_retry()).toBe('Retry')
  })

  it('counts in the language it speaks', () => {
    phone.languages = ['de']
    followSystem()
    expect(m.settings_signOutQueued({ count: 1 })).toMatch(/^1 Änderung auf .* wird sie gelöscht\.$/)
    expect(m.settings_signOutQueued({ count: 2 })).toMatch(/^2 Änderungen auf .* werden sie gelöscht\.$/)
  })
})

it('speaks the phone language before anything followed it, as in a background run', async () => {
  phone.languages = ['de']
  vi.resetModules()
  await import('./locale')
  const fresh = await import('../paraglide/messages')
  expect(fresh.m.common_retry()).toBe('Erneut versuchen')
})
