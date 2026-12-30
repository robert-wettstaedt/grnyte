import { expect, it } from 'vitest'
import { replaced, spotAt, writeOf, type Edited } from './edited'

const SPOT = { estimated: false, lat: 50.5, long: 8.25 }
const seed: Edited = { description: 'Bad landing', name: 'The Arch', pin: SPOT }

it.each([
  ['moved', spotAt(50.6, 8.25, false)],
  ['marked as a rough guess', spotAt(50.5, 8.25, true)],
  ['removed', null],
])('names the location it replaces when it is %s', (_, pin) => {
  expect(replaced(seed, { ...seed, pin })).toEqual({ pin: SPOT })
})

it('says that a first location replaces none', () => {
  expect(replaced({ ...seed, pin: null }, { ...seed, pin: SPOT })).toEqual({ pin: null })
})

it('leaves the location out when it reads the same, also from another object', () => {
  expect(replaced(seed, { ...seed, name: 'Arch', pin: spotAt(50.5, 8.25, false) })).toEqual({ name: 'The Arch' })
  expect(replaced({ ...seed, pin: null }, { ...seed, pin: null })).toEqual({})
})

it('never names a location that is not known, nor one of an area', () => {
  expect(replaced({ ...seed, pin: undefined }, { ...seed, pin: SPOT })).toEqual({})
  expect(replaced({ description: '', name: 'North' }, { description: '', name: 'South' })).toEqual({ name: 'North' })
})

it('reads a queued edit as the form holds it', () => {
  const texts = { description: '', name: 'Arch' }
  const was = { pin: SPOT }
  expect(writeOf({ ...texts, estimated: 'true', lat: '50.6', long: '8.25', was })).toEqual({
    ...texts,
    pin: spotAt(50.6, 8.25, true),
    was,
  })
  expect(writeOf({ ...texts, lat: '50.6', long: '8.25', was }).pin).toEqual(spotAt(50.6, 8.25, false))
  expect(writeOf({ ...texts, was }).pin).toBeNull()
})
