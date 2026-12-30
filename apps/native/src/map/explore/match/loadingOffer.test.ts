import { expect, it } from 'vitest'
import { loadingOffer } from './loadingOffer'

const DONE = { answered: true, covered: false, drawn: true, pressed: false, ready: true }
const LOADING = { kind: 'syncing' }

it('says nothing once the map shows what was asked', () => {
  expect(loadingOffer(DONE)).toBeUndefined()
})

it('answers a pressed Apply without delay', () => {
  expect(loadingOffer({ ...DONE, pressed: true })).toEqual({ kind: 'syncing', now: true })
})

it('goes on while the rows are read and the markers drawn', () => {
  expect(loadingOffer({ ...DONE, answered: false })).toEqual(LOADING)
  expect(loadingOffer({ ...DONE, drawn: false })).toEqual(LOADING)
})

it('leaves a covered map to the list over it, but not one that has yet to start', () => {
  expect(loadingOffer({ ...DONE, answered: false, covered: true, drawn: false })).toBeUndefined()
  expect(loadingOffer({ ...DONE, covered: true, ready: false })).toEqual(LOADING)
})
