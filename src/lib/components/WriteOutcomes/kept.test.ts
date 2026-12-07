import { expect, it, vi } from 'vitest'
import { shownOnPage } from './kept'

vi.mock('$lib/state/engine', () => ({ refusals: () => [] }))

const edit = {
  href: '/routes/4/edit',
  subject: { kind: 'route', name: 'Karma', page: 'routes:4', what: 'edit' },
} as const
const lines = {
  href: '/blocks/3/topos/edit?topo=8',
  subject: { kind: 'block', name: 'Ufo', page: 'blocks:3', what: 'lines' },
} as const

it.each([
  ['its entity page', edit, '/routes/4', true],
  ['the form it restores into', edit, '/routes/4/edit', true],
  ['the topo editor it restores into', lines, '/blocks/3/topos/edit', true],
  ['another route', edit, '/routes/5', false],
  ['an ascent on its route', { ...edit, subject: { ...edit.subject, what: 'ascent' } }, '/routes/4', false],
] as const)('leaves the top notice to %s: %s', (_, refusal, pathname, shown) => {
  expect(shownOnPage(refusal as never, pathname)).toBe(shown)
})
