import { describe, expect, it } from 'vitest'
import { openedWith, typed } from './newForm'

const EMPTY = { description: '', name: '' }

describe('openedWith', () => {
  it('opens empty without a refused write', () => {
    expect(openedWith(EMPTY, undefined)).toBe(EMPTY)
  })

  it('opens with the refused values', () => {
    expect(openedWith(EMPTY, { values: { description: 'Sand', name: 'Wald' } })).toEqual({
      description: 'Sand',
      name: 'Wald',
    })
  })
})

describe('typed', () => {
  it('is nothing before a change', () => {
    expect(typed(EMPTY, {})).toBe(false)
  })

  it('is something once a field differs', () => {
    expect(typed(EMPTY, { name: 'W' })).toBe(true)
  })

  it('is nothing again once the text is taken back', () => {
    expect(typed(EMPTY, { name: '' })).toBe(false)
  })
})
