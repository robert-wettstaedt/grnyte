import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import WriteOutcomes from './WriteOutcomes.svelte'

vi.mock('$lib/state/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))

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
  render(WriteOutcomes, { ondismiss: () => {}, refusals: [group] })

  expect(screen.getAllByRole('button', { name: 'Dismiss' })).toHaveLength(1)
  await fireEvent.click(screen.getByRole('button', { name: 'Copy' }))

  expect(writeText).toHaveBeenCalledWith('first\n\na reply')
  vi.unstubAllGlobals()
})

it('offers Open instead of Copy while the card is on the device', () => {
  render(WriteOutcomes, { ondismiss: () => {}, refusals: [{ ...group, href: '/events/3' }] })

  expect(screen.getByRole('link', { name: 'Open' }).getAttribute('href')).toBe('/events/3?restore=w1')
  expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull()
})
