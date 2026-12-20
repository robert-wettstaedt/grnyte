import { fireEvent, render, screen } from '@testing-library/svelte'
import { expect, it, vi } from 'vitest'
import ReviewLine from './ReviewLine.svelte'

vi.mock('$lib/ui/context/motion.svelte', () => ({ motion: () => 0, prefersStill: () => true }))
const users = vi.hoisted(() => ({
  data: [
    { id: 4, username: 'Anna' },
    { id: 5, username: 'Ben' },
  ] as undefined | unknown[],
  phase: { kind: 'answered' },
}))
vi.mock('$lib/entities/membership/user/model/resources.svelte', () => ({ usersByIds: () => users }))
const discardRefusal = vi.hoisted(() => vi.fn())
vi.mock('$lib/ui/connectivity/engine', () => ({ discardRefusal, refusals: () => [] }))
vi.mock('$lib/ui/context/global.svelte', () => ({ getGlobalState: () => ({ user: { id: 7 } }) }))

const refusal = {
  args: '{}',
  conflicts: [
    { at: null, by: 4, field: 'name' },
    { at: null, by: 5, field: 'description' },
    { at: null, by: 4, field: 'gradeFk' },
  ],
  href: '/routes/3/edit',
  id: 'w1',
  message: null,
  name: 'routes.update',
}

it('names the first of two editors and counts the other, with Review opening the refused edit', () => {
  const { container } = render(ReviewLine, { refusal })

  expect(container.querySelector('p .block')?.textContent).toBe('Anna and 1 other changed this while you were offline')
  expect(screen.getByRole('link', { name: 'Review' }).getAttribute('href')).toBe('/routes/3/edit?restore=w1')
})

it('holds a word-wide placeholder where the name goes until the editors sync', () => {
  users.data = undefined
  users.phase = { kind: 'pending' }
  const { container } = render(ReviewLine, { refusal })
  const sentence = container.querySelector('p .block')

  expect(sentence?.firstElementChild?.classList.contains('animate-pulse')).toBe(true)
  expect(sentence?.textContent).toBe(' and 1 other changed this while you were offline')
})

it('discards the refused edit from its page, where the top notice steps back', async () => {
  render(ReviewLine, { refusal })
  await fireEvent.click(screen.getByRole('button', { name: 'Discard my edit' }))

  expect(discardRefusal).toHaveBeenCalledWith('w1')
})
