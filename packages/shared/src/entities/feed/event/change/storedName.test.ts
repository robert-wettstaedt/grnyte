import { readStoredName } from '#entities/feed/event/change/storedName'
import { describe, expect, it } from 'vitest'

const read = (value: string | undefined) =>
  readStoredName(value, (order) => (order == null ? 'Unnamed' : `Block ${order + 1}`))

describe('readStoredName', () => {
  it('leaves a name as written, and no value as none', () => {
    expect(read('Kante')).toBe('Kante')
    expect(read(undefined)).toBeUndefined()
  })

  it('words a nameless route, and a nameless block by its place', () => {
    expect(read('\u0001')).toBe('Unnamed')
    expect(read('\u00012')).toBe('Block 3')
  })
})
