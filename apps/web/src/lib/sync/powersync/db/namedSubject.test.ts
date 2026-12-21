import type { Subject } from '$lib/sync/powersync/queue/queue'
import { describe, expect, it } from 'vitest'
import { namedSubject } from './namedSubject'

const stored = (subject: Partial<Subject>): Subject => ({
  kind: 'route',
  name: '',
  page: 'x',
  what: 'edit',
  ...subject,
})

describe('the subject a refusal notice shows', () => {
  it('names a nameless block by its place in the sector', () => {
    expect(namedSubject(stored({ kind: 'block', order: 2 })).name).toBe('Block 3')
  })

  it('has no place to go by for a nameless route, or for a refused block whose row is gone', () => {
    expect(namedSubject(stored({})).name).toBe('Unnamed')
    expect(namedSubject(stored({ kind: 'block' })).name).toBe('Unnamed')
  })

  it('keeps a stored name, trimmed, and everything else of the subject', () => {
    expect(namedSubject(stored({ kind: 'block', name: ' Ufo ', order: 0, page: 'blocks:7' }))).toMatchObject({
      kind: 'block',
      name: 'Ufo',
      page: 'blocks:7',
      what: 'edit',
    })
  })
})
