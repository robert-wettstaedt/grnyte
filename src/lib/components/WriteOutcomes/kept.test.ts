import { expect, it, vi } from 'vitest'
import { shownOnPage } from './kept'

vi.mock('$lib/state/engine', () => ({ refusals: () => [] }))

const edit = {
  href: '/routes/4/edit',
  id: 'w1',
  subject: { kind: 'route', name: 'Karma', page: 'routes:4', what: 'edit' },
} as const
const lines = {
  href: '/blocks/3/topos/edit?topo=8',
  id: 'w2',
  subject: { kind: 'block', name: 'Ufo', page: 'blocks:3', what: 'lines' },
} as const

it.each([
  ['its entity page', edit, '/routes/4', true],
  ['the form restoring it', edit, '/routes/4/edit?restore=w1', true],
  ['the form open without restoring it', edit, '/routes/4/edit', false],
  ['the form restoring another refusal', edit, '/routes/4/edit?restore=w9', false],
  ['the topo editor restoring it', lines, '/blocks/3/topos/edit?topo=8&restore=w2', true],
  ['another route', edit, '/routes/5', false],
  ['an ascent on its route', { ...edit, subject: { ...edit.subject, what: 'ascent' } }, '/routes/4', false],
] as const)('leaves the top notice to %s: %s', (_, refusal, pathname, shown) => {
  const url = new URL(pathname, 'http://x')
  expect(shownOnPage(refusal as never, url.pathname, url.searchParams.get('restore'))).toBe(shown)
})
