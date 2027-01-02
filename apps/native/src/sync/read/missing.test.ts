import { describe, expect, it } from 'vitest'
import { derivedState, missing, rowsState } from './missing'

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

describe('what a list shows', () => {
  const answered = { answered: true, failed: false }
  const waiting = { answered: false, failed: false }
  const failed = { answered: false, failed: true }
  const state = (list: Partial<Parameters<typeof rowsState>[0]>) =>
    rowsState({ offline: false, read: answered, shown: 0, synced: true, ...list })

  it('is empty only once everything has synced and was read since', () => {
    expect(state({})).toBe('empty')
    expect(state({ read: waiting })).toBe('loading')
    expect(state({ synced: false })).toBe('loading')
  })

  it('is not downloaded while offline before the first sync', () => {
    expect(state({ offline: true, synced: false })).toBe('notDownloaded')
    expect(state({ offline: true })).toBe('empty')
  })

  it('has failed when it cannot be read', () => {
    expect(state({ read: failed })).toBe('failed')
  })

  it('keeps the rows that are there while more arrive, offline and while they are read again', () => {
    expect(state({ shown: 1, synced: false })).toBe('rows')
    expect(state({ offline: true, shown: 1, synced: false })).toBe('rows')
    expect(state({ read: waiting, shown: 1 })).toBe('rows')
    expect(state({ read: failed, shown: 1 })).toBe('rows')
  })
})

describe('what a list derived from all rows shows', () => {
  const state = (list: Partial<Parameters<typeof derivedState>[0]>) =>
    derivedState({ offline: false, read: { answered: true, failed: false }, shown: 1, synced: true, ...list })

  it('shows only what nothing that is missing could change', () => {
    expect(state({})).toBe('rows')
    expect(state({ shown: 0 })).toBe('empty')
    expect(state({ offline: true })).toBe('rows')
  })

  it('says why it waits although there are rows', () => {
    expect(state({ synced: false })).toBe('loading')
    expect(state({ read: { answered: false, failed: false } })).toBe('loading')
    expect(state({ offline: true, synced: false })).toBe('notDownloaded')
    expect(state({ read: { answered: true, failed: true } })).toBe('failed')
  })
})
