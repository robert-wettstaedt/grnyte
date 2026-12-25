import { FIELD_EDIT_OBJECT_TYPES, isAscentEvent, objectOf } from '#entities/feed/event/object'
import { describe, expect, it } from 'vitest'

describe('objectOf', () => {
  it.each([
    ['area', { areaFk: 1 }],
    ['ascent', { ascentFk: 1 }],
    ['block', { blockFk: 1 }],
    ['file', { fileFk: 1 }],
    ['route', { routeFk: 1 }],
    ['user', { subjectFk: 1 }],
  ])('reads the %s a row is about', (type, column) => {
    const empty = { areaFk: null, ascentFk: null, blockFk: null, fileFk: null, routeFk: null, subjectFk: null }
    expect(objectOf({ ...empty, ...column })).toEqual({ id: 1, type })
  })

  it('answers nothing for a row about nothing', () => {
    expect(objectOf({ areaFk: null })).toBeUndefined()
  })
})

describe('isAscentEvent', () => {
  it('counts what happens to an ascent as a send, but not a photo removed from it', () => {
    expect(isAscentEvent({ ascent: true, verb: 'create' })).toBe(true)
    expect(isAscentEvent({ ascent: true, verb: 'remove' })).toBe(false)
    expect(isAscentEvent({ ascent: false, verb: 'create' })).toBe(false)
  })
})

describe('FIELD_EDIT_OBJECT_TYPES', () => {
  it('holds places and files, not ascents or people', () => {
    expect([...FIELD_EDIT_OBJECT_TYPES]).toEqual(['area', 'block', 'file', 'route'])
  })
})
