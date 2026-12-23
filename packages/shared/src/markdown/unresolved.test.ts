import { unresolvedReferences } from '#markdown/unresolved'
import { describe, expect, it } from 'vitest'

const found = [{ id: 1 }]

describe('unresolvedReferences', () => {
  it('says nothing about a missing id while rows may still come', () => {
    expect(unresolvedReferences('routes', [1, 2], found, 'arriving')).toEqual([])
  })

  it('calls a missing id deleted once the read has answered, and leaves the found one alone', () => {
    expect(unresolvedReferences('routes', [1, 2], found, 'answered')).toEqual([
      { id: 2, missing: true, name: '', type: 'routes', unavailable: false },
    ])
  })

  it('calls a missing id unavailable when the read could not answer', () => {
    expect(unresolvedReferences('blocks', [2], found, 'unanswered')).toEqual([
      { id: 2, missing: true, name: '', type: 'blocks', unavailable: true },
    ])
  })
})
