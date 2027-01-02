import { expect, it } from 'vitest'
import { personOf } from './person'

const arrived = { answered: true, failed: false, offline: false, synced: true }
const row = { account: 'a-1', name: 'anna' }

it('answers with the person as soon as the row is there, before the members arrived', () => {
  expect(personOf(row, { ...arrived, synced: false })).toEqual({ person: { account: 'a-1', name: 'anna' } })
})

it('says why there is no person', () => {
  expect(personOf(undefined, arrived)).toEqual({ state: 'notFound' })
  expect(personOf(undefined, { ...arrived, answered: false })).toEqual({ state: 'loading' })
  expect(personOf(undefined, { ...arrived, synced: false })).toEqual({ state: 'loading' })
  expect(personOf(undefined, { ...arrived, offline: true, synced: false })).toEqual({ state: 'notDownloaded' })
  expect(personOf(undefined, { ...arrived, failed: true })).toEqual({ state: 'failed' })
})

it('names a person without a name', () => {
  expect(personOf({ account: 'a-1', name: null }, arrived)).toEqual({ person: { account: 'a-1', name: 'Someone' } })
})
