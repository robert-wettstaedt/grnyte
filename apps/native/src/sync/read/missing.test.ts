import { expect, it } from 'vitest'
import { missing } from './missing'

const read = { answered: true, failed: false, offline: false, synced: true }

it('is gone only once the stream has arrived and the read has answered since', () => {
  expect(missing(read)).toBe('gone')
  expect(missing({ ...read, synced: false })).toBe('loading')
  expect(missing({ ...read, answered: false })).toBe('loading')
})

it('stops waiting offline only for what never arrived', () => {
  expect(missing({ ...read, offline: true, synced: false })).toBe('notDownloaded')
  expect(missing({ ...read, offline: true })).toBe('gone')
})

it('says first that the read failed', () => {
  expect(missing({ answered: false, failed: true, offline: true, synced: false })).toBe('failed')
})
