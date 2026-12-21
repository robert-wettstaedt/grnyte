import '$lib/components/forms/core/screen.fixture'
import { settle } from '$lib/components/forms/core/screen.fixture'
import { setLocale } from '$lib/paraglide/runtime'
import { toaster } from '$lib/ui/context/toast/toast'
import { formatMomentDate } from '@grnyte/shared/i18n/relativeTime'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import SignedInDevices from './SignedInDevices.svelte'

type Device = { activeAt: Date; current: boolean; id: string; signedInAt: Date }

const held = vi.hoisted(() => ({
  query: null as unknown,
  signOutDevice: vi.fn(),
  signOutOthers: vi.fn(async () => {}),
}))
vi.mock('$lib/auth/session/session.remote', () => ({
  signedInDevices: () => held.query,
  signOutDevice: held.signOutDevice,
  signOutOthers: held.signOutOthers,
}))

const HOUR = 3_600_000
// Reactive, as Kit's query is: the refresh below changes `current` and the list follows.
let query = $state<{ current: Device[]; error: undefined; ready: boolean; refresh: ReturnType<typeof vi.fn> }>()!

beforeEach(() => {
  query = {
    current: [
      { activeAt: new Date(), current: true, id: 'laptop', signedInAt: new Date(Date.now() - 2 * HOUR) },
      {
        activeAt: new Date(Date.now() - HOUR),
        current: false,
        id: 'phone',
        signedInAt: new Date(Date.now() - 3 * HOUR),
      },
    ],
    error: undefined,
    ready: true,
    refresh: vi.fn(async () => {
      query.current = query.current.filter((device) => device.id !== 'phone')
    }),
  }
  held.query = query
})

const rows = () => [...document.querySelectorAll('[data-device]')]

it('marks this device and offers "Sign out" only on the other one', async () => {
  render(SignedInDevices)
  await settle()

  expect(rows()).toHaveLength(2)
  expect(rows()[0].textContent).toContain('This device')
  expect(rows()[0].querySelector('button')).toBeNull()
  expect(rows()[1].querySelector('button')?.textContent).toContain('Sign out')
})

it('shows the other device pending until the command answers, then drops it after a refresh', async () => {
  let answer = () => {}
  held.signOutDevice.mockImplementationOnce(() => new Promise<void>((done) => (answer = done)))
  render(SignedInDevices)
  await settle()

  const button = rows()[1].querySelector('button')!
  await fireEvent.click(button)
  await settle()
  expect(held.signOutDevice).toHaveBeenCalledWith({ id: 'phone' })
  expect(button.disabled).toBe(true)
  expect(button.querySelector('.hidden')).toBeNull()

  answer()
  await settle()
  expect(query.refresh).toHaveBeenCalledOnce()
  expect(rows()).toHaveLength(1)
})

it('renders the times in German', async () => {
  setLocale('de', { reload: false })
  onTestFinished(() => setLocale('en', { reload: false }))
  render(SignedInDevices)
  await settle()

  expect(screen.getByText('Dieses Gerät')).toBeTruthy()
  const day = formatMomentDate(Date.now() - 3 * HOUR, Date.now(), 'de')
  expect(rows()[1].textContent).toContain(`Angemeldet am ${day}`)
  expect(rows()[1].textContent).toContain('Zuletzt aktiv vor 1 Stunde')
})

it('titles each device by its sign-in day, with this device or its last activity below', async () => {
  render(SignedInDevices)
  await settle()

  const day = (at: number) => formatMomentDate(at, Date.now(), 'en')
  expect(rows()[0].textContent).toContain(`Signed in on ${day(Date.now() - 2 * HOUR)}`)
  expect(rows()[0].textContent).not.toContain('Last active')
  expect(rows()[1].textContent).toContain(`Signed in on ${day(Date.now() - 3 * HOUR)}`)
  expect(rows()[1].textContent).toContain('Last active 1 hour ago')
})

it('signs the other devices out from a card of its own, with the board’s toast', async () => {
  const toast = vi.spyOn(toaster, 'create')
  render(SignedInDevices)
  await settle()

  expect(screen.getByText('Signs you out everywhere except here.')).toBeTruthy()
  const others = screen.getByText('Other devices').closest('.rounded-xl')!
  expect(others.contains(rows()[0])).toBe(false)
  await fireEvent.click(others.querySelector('button')!)
  await settle()

  expect(held.signOutOthers).toHaveBeenCalledOnce()
  expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Signed out other devices' }))
})

it('says "on" once the last activity reads as a date', async () => {
  query.current[1].activeAt = new Date(Date.now() - 10 * 24 * HOUR)
  const { unmount } = render(SignedInDevices)
  await settle()
  expect(rows()[1].textContent).toMatch(/Last active on [A-Z][a-z]{2} \d/)
  unmount()

  setLocale('de', { reload: false })
  onTestFinished(() => setLocale('en', { reload: false }))
  render(SignedInDevices)
  await settle()
  expect(rows()[1].textContent).toMatch(/Zuletzt aktiv am \d{1,2}\. /)
})
