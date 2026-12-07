import { describe, expect, it } from 'vitest'
import { createConflicts } from './conflicts.svelte'

describe('createConflicts', () => {
  it('has no other side under Mine while the row is pending', () => {
    const conflicts = createConflicts(() => false)
    conflicts.add([{ at: null, by: 2, field: 'name' }], true)
    const view = conflicts.view('name', { set: () => {}, value: () => 'mine' })
    expect(view?.other).toBeUndefined()
  })

  it('shows Theirs when the value comes back to theirs, and Mine restores the last own value', () => {
    let value: unknown = 'mine'
    const conflicts = createConflicts(() => ({ name: 'theirs' }))
    conflicts.add([{ at: null, by: 2, field: 'name' }], true)
    const access = { set: (next: unknown) => (value = next), value: () => value }
    conflicts.view('name', access)?.typed(value)
    value = 'theirs'
    conflicts.view('name', access)?.typed(value)
    expect(conflicts.view('name', access)?.side).toBe('theirs')

    conflicts.view('name', access)?.pick('mine')
    expect(value).toBe('mine')
  })
})
