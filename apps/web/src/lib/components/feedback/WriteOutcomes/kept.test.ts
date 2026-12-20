import { expect, it, vi } from 'vitest'
import { refusalsWait, reopenCreate, shownOnPage } from './kept'

const engine = vi.hoisted(() => ({ answered: true, kept: [] as unknown[], requeueRefusal: vi.fn(async () => {}) }))
vi.mock('$lib/ui/connectivity/engine', () => ({
  refusals: () => engine.kept,
  refusalsAnswered: () => engine.answered,
  requeueRefusal: engine.requeueRefusal,
}))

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

it('reopens a refused sector with what was typed, its name marked once seeded, and requeues what waits on it', async () => {
  const sector = { name: 'Neu', parentFk: '3', regionFk: '1', uuid: 'sector-uuid' }
  const message = JSON.stringify({ message: 'areas_nameExists' })
  engine.kept = [
    { args: '{}', id: 'w8', message, name: 'ascents.create' },
    { args: JSON.stringify(sector), dependents: 3, field: 'name', id: 'w9', message, name: 'areas.create' },
  ]
  const store = { fields: {} as never, setIssue: vi.fn() }

  expect(reopenCreate(store, 'w8')).toBeUndefined()
  const reopened = reopenCreate(store, 'w9')
  expect(reopened?.args).toEqual(sector)
  expect(store.setIssue).not.toHaveBeenCalled()
  await Promise.resolve()
  expect(store.setIssue).toHaveBeenCalledWith('name', message)
  await reopened?.requeue()
  expect(engine.requeueRefusal).toHaveBeenCalledWith('w9')
})

it('leaves a refusal of the parent to the "Belongs to" row, unmarked on the form', async () => {
  const message = JSON.stringify({ message: 'areas_parentMerged' })
  const block = { areaId: '4', name: 'Ufo', uuid: 'block-uuid' }
  engine.kept = [
    { args: JSON.stringify(block), dependents: 0, field: 'areaId', id: 'w7', message, name: 'blocks.create' },
  ]
  const store = { fields: {} as never, setIssue: vi.fn() }

  expect(reopenCreate(store, 'w7')?.parentIssue).toBe(message)
  await Promise.resolve()
  expect(store.setIssue).not.toHaveBeenCalled()
})

it('holds a form restoring a refusal until the refusals are read, and no other form', () => {
  engine.answered = false
  const restoring = refusalsWait('w9').resource
  expect([restoring.phase.kind, restoring.data]).toEqual(['loading', undefined])
  expect(refusalsWait(null).resource.phase.kind).toBe('answered')

  engine.answered = true
  expect(restoring.phase.kind).toBe('answered')
  expect(restoring.data).not.toBeUndefined()
})
