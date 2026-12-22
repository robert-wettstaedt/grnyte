import '$lib/components/forms/core/screen.fixture'
import type { UserSettings } from '$lib/entities/membership/user/model/dto'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { flushSync } from 'svelte'
import { beforeEach, expect, it, vi } from 'vitest'
import Page from './+page.svelte'

const updateUserSettings = vi.hoisted(() => vi.fn((_: object) => new Promise(() => {})))
/** The signed-in user's synced settings, as another device may change them. */
const settings = $state<Pick<UserSettings, 'contactLocale' | 'gradingScale' | 'unitSystem'>>({
  gradingScale: 'FB',
  unitSystem: null,
})
const setLocale = vi.hoisted(() => vi.fn())

vi.mock('$app/state', () => ({ page: { data: {}, url: new URL('http://localhost/settings') } }))
vi.mock('$lib/paraglide/runtime', async (original) => ({ ...(await original<object>()), setLocale }))
vi.mock('$lib/entities/membership/user/write/writes', () => ({ updateUserSettings }))
vi.mock('$lib/entities/membership/region/write/regions.remote', () => ({
  listMyInvitations: () => ({ current: [] }),
}))
vi.mock('$lib/entities/membership/region/write/writes', () => ({ acceptMyInvitation: vi.fn() }))
vi.mock('$lib/components/status/InstallApp.svelte', () => ({ default: () => {} }))
vi.mock('$lib/ui/context/global.svelte', () => ({
  getGlobalState: () => ({
    get gradingScale() {
      return settings.gradingScale
    },
    user: { id: 7, username: 'ada', userSettings: settings },
    userRegions: [],
  }),
}))

beforeEach(() => {
  updateUserSettings.mockClear()
  setLocale.mockClear()
  Object.assign(settings, { contactLocale: undefined, gradingScale: 'FB', unitSystem: null })
})

// A pattern for the rows whose label also holds a hint.
const select = (name: RegExp | string) => screen.getByLabelText<HTMLSelectElement>(name)

it('shows a grade scale and units changed on another device while the page is open', () => {
  render(Page)
  Object.assign(settings, { gradingScale: 'V', unitSystem: 'imperial' })
  flushSync()

  expect([select('Grade scale').value, select('Units').value]).toEqual(['V', 'imperial'])
})

it('shows a chosen value at once and sends only that field, automatic units as none', async () => {
  settings.unitSystem = 'metric'
  render(Page)
  await fireEvent.change(select('Units'), { target: { value: 'auto' } })

  expect(select('Units').value).toBe('auto')
  expect(updateUserSettings).toHaveBeenCalledExactlyOnceWith({ unitSystem: null })
})

it('changes only the language of this device from the language select', async () => {
  render(Page)
  await fireEvent.change(select(/^Language/), { target: { value: 'de' } })

  expect(setLocale).toHaveBeenCalledExactlyOnceWith('de')
  expect(updateUserSettings).not.toHaveBeenCalled()
})

it('shows English as the email and notification language when none is stored', () => {
  render(Page)

  expect(select(/^Email language/).value).toBe('en')
})

it('shows an email and notification language changed on another device while the page is open', () => {
  render(Page)
  settings.contactLocale = 'de'
  flushSync()

  expect(select(/^Email language/).value).toBe('de')
})

it('sends a chosen email and notification language alone and leaves the language of this device', async () => {
  render(Page)
  await fireEvent.change(select(/^Email language/), { target: { value: 'de' } })

  expect(select(/^Email language/).value).toBe('de')
  expect(updateUserSettings).toHaveBeenCalledExactlyOnceWith({ contactLocale: 'de' })
  expect(setLocale).not.toHaveBeenCalled()
})
