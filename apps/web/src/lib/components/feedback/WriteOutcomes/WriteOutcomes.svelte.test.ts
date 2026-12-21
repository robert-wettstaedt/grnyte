import { toDisplayName } from '$lib/entities/ref/displayName'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import WriteOutcomes from './WriteOutcomes.svelte'

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
const page = vi.hoisted(() => ({ url: new URL('http://localhost/') }))
vi.mock('$app/state', () => ({ page }))
const replaceUrl = vi.hoisted(() => vi.fn())
vi.mock('$lib/ui/navigation/navigation.svelte', () => ({ replaceUrl }))

const group = {
  args: JSON.stringify({ body: 'first', eventId: 3, uuid: crypto.randomUUID() }),
  id: 'w1',
  message: null,
  name: 'reactions.postComment',
  text: 'first\n\na reply',
}

it('shows one notice for a refused comment and its replies, and copies their words when the card is gone', async () => {
  const writeText = vi.fn(async () => {})
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [group] })

  expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1)
  await fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

  expect(writeText).toHaveBeenCalledWith('first\n\na reply')
  vi.unstubAllGlobals()
})

it('offers Open instead of Copy while the card is on the device', () => {
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [{ ...group, href: '/events/3' }] })

  expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe('/events/3?restore=w1')
  expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
})

it.each([
  [{ kind: 'route', name: toDisplayName('Kante'), page: 'routes:4', what: 'edit' }, 'Route Kante: edit not saved'],
  [
    { kind: 'sector', name: toDisplayName('Nordwand'), page: 'areas:2', what: 'edit' },
    'Sector Nordwand: edit not saved',
  ],
  [{ kind: 'block', name: toDisplayName('Ufo'), page: 'blocks:3', what: 'lines' }, 'Block Ufo: topo lines not saved'],
  [{ kind: 'route', name: toDisplayName('Kante'), page: 'routes:4', what: 'ascent' }, 'Route Kante: ascent not saved'],
  [
    { kind: 'ascent', name: toDisplayName('Kante'), page: 'ascents:9', what: 'edit' },
    'Ascent on Kante: edit not saved',
  ],
] as const)('names the subject a refused write was about', (subject, line) => {
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [{ ...group, subject }] })

  expect(screen.getByText(line)).toBeTruthy()
})

it('keeps the general title when the subject is gone from the device', () => {
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [group] })

  expect(screen.getByText('A change from this device wasn’t saved')).toBeTruthy()
})

it.each([
  ['/blocks/7/topos/edit', ['http://localhost:3000/blocks/7/topos/edit?topo=9&restore=w1']],
  ['/blocks/7', undefined],
])('replaces the history entry only when Open restores the form already on screen (%s)', async (pathname, replaced) => {
  page.url = new URL(pathname, 'http://localhost')
  replaceUrl.mockClear()
  render(WriteOutcomes, {
    ondiscard: () => {},
    ondismiss: () => {},
    refusals: [{ ...group, href: '/blocks/7/topos/edit?topo=9' }],
  })

  await fireEvent.click(screen.getByRole('link', { name: 'Open' }))

  expect(replaceUrl.mock.calls[0]).toEqual(replaced)
})

it('keeps the topo the editor reopens on, beside the restore', () => {
  render(WriteOutcomes, {
    ondiscard: () => {},
    ondismiss: () => {},
    refusals: [{ ...group, href: '/blocks/7/topos/edit?topo=9' }],
  })

  expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe('/blocks/7/topos/edit?topo=9&restore=w1')
})

it('says a field conflict', () => {
  const message = JSON.stringify({ message: 'queued_fieldChanged' })
  render(WriteOutcomes, {
    ondiscard: () => {},
    ondismiss: () => {},
    refusals: [{ ...group, href: '/blocks/7/edit', message }],
  })

  expect(screen.getByText('Someone else changed it before you. Open it to check your change.')).toBeTruthy()
})

const edit = {
  args: JSON.stringify({ id: '4', name: 'Kante links', was: { name: 'Kante' } }),
  id: 'w2',
  message: null,
  name: 'routes.update',
  writes: [JSON.stringify({ id: '4', name: 'Kante links', was: { name: 'Kante' } })],
}

it('offers to discard a refused edit instead of dismissing it', async () => {
  const ondiscard = vi.fn()
  const ondismiss = vi.fn()
  render(WriteOutcomes, { ondiscard, ondismiss, refusals: [{ ...edit, href: '/routes/4/edit' }] })

  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
  await fireEvent.click(screen.getByRole('button', { name: 'Discard my edit' }))

  expect(ondiscard).toHaveBeenCalledWith('w2')
  expect(ondismiss).not.toHaveBeenCalled()
})

it('says an edit whose subject is gone cannot be opened, and offers its words to copy', () => {
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [{ ...edit, text: 'Kante links' }] })

  expect(screen.getByText('It was deleted meanwhile, so your edit cannot be opened again.')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
})

it('names a refused move with the reason the server gave', () => {
  const move = {
    args: '{}',
    href: '/routes/7',
    id: 'w3',
    message: '{"message":"routes_movedFirst"}',
    name: 'routes.move',
    subject: { kind: 'route', name: toDisplayName('Kante'), page: 'routes:7', what: 'move' },
  } as const
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [move] })

  expect(screen.getByText('Route Kante: not moved')).toBeTruthy()
  expect(screen.getByText(/Someone moved this route before your move arrived/)).toBeTruthy()
})

it.each([
  ['blocks.reorder', 'reorder', 'Sector Nord: order not saved'],
  ['areas.merge', 'merge', 'Sector Nord: not merged'],
] as const)('names a refused %s', (name, what, line) => {
  const refusal = {
    args: '{}',
    href: '/areas/3',
    id: 'w4',
    message: '{"message":"queued_fieldChanged"}',
    name,
    subject: { kind: 'sector', name: toDisplayName('Nord'), page: 'areas:3', what },
  } as const
  render(WriteOutcomes, { ondiscard: () => {}, ondismiss: () => {}, refusals: [refusal] })

  expect(screen.getByText(line)).toBeTruthy()
})

it('shows a refused sector as one notice counting what waits with it, with Open, Copy and Discard', async () => {
  const ondiscard = vi.fn()
  const sector = {
    args: '{}',
    dependents: 3,
    href: '/areas/add?parent=2',
    id: 'w9',
    message: null,
    name: 'areas.create',
    subject: { kind: 'sector', name: toDisplayName('Neu'), page: 'areas:-4', what: 'create' },
    text: 'Neu\n\nUfo',
  } as const
  render(WriteOutcomes, { ondiscard, ondismiss: () => {}, refusals: [sector] })

  expect(screen.getByText('Sector Neu: not added')).toBeTruthy()
  expect(screen.getByText('3 more changes depend on it and wait with it.')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Open' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull()
  await fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
  expect(ondiscard).toHaveBeenCalledWith('w9')
})
