import { describe, expect, it } from 'vitest'
import { filterAscents, filterChoices, listState } from './filter'

const ASCENTS = [{ type: 'flash' }, { type: 'attempt' }, { type: 'flash' }, { type: 'repeat' }] as const

it('counts every type in the form order, "All" first, a type nobody logged included', () => {
  expect(filterChoices(ASCENTS).map(({ count, key }) => `${key} ${count}`)).toEqual([
    'all 4',
    'flash 2',
    'redpoint 0',
    'attempt 1',
    'repeat 1',
  ])
})

it('keeps one type, or all of them', () => {
  expect(filterAscents(ASCENTS, 'flash')).toHaveLength(2)
  expect(filterAscents(ASCENTS, 'redpoint')).toEqual([])
  expect(filterAscents(ASCENTS, 'all')).toHaveLength(4)
})

describe('listState', () => {
  const read = {
    activitySynced: true,
    ascentsRead: { answered: true, failed: false },
    guidebookSynced: true,
    offline: false,
    route: {},
    routeRead: { answered: true, failed: false },
    shown: 0,
    userId: 1,
  }
  const waiting = { answered: false, failed: false }
  const failed = { answered: false, failed: true }

  it('says a route is missing only once the guidebook has arrived', () => {
    expect(listState({ ...read, guidebookSynced: false, route: undefined })).toBe('loading')
    expect(listState({ ...read, route: undefined })).toBe('notFound')
  })

  it('does not call a route missing while it is still being read', () => {
    expect(listState({ ...read, route: undefined, routeRead: waiting })).toBe('loading')
  })

  it('waits for who is reading, or their own ascents would start among the others', () => {
    expect(listState({ ...read, shown: 2, userId: undefined })).toBe('loading')
  })

  it('says there are no ascents only once the activity has arrived and the read answered', () => {
    expect(listState({ ...read, activitySynced: false })).toBe('loading')
    expect(listState({ ...read, ascentsRead: waiting })).toBe('loading')
    expect(listState(read)).toBe('empty')
  })

  it('shows the rows that are here while more may come, or after a read that failed', () => {
    expect(listState({ ...read, activitySynced: false, shown: 2 })).toBe('rows')
    expect(listState({ ...read, ascentsRead: failed, shown: 2 })).toBe('rows')
  })

  it('takes a part of the ascents for all of them only where that does no harm', () => {
    const own = { ...read, shown: 1, whole: true }
    expect(listState(own)).toBe('rows')
    expect(listState({ ...own, activitySynced: false })).toBe('loading')
    expect(listState({ ...own, activitySynced: false, offline: true })).toBe('notDownloaded')
    // The activity has just arrived, and the read still holds what was here before.
    expect(listState({ ...own, ascentsRead: waiting })).toBe('loading')
    expect(listState({ ...own, ascentsRead: failed })).toBe('failed')
  })

  it('stops waiting offline for what never arrived', () => {
    expect(listState({ ...read, guidebookSynced: false, offline: true, route: undefined })).toBe('notDownloaded')
    expect(listState({ ...read, activitySynced: false, offline: true })).toBe('notDownloaded')
  })

  it('answers offline from what has arrived before', () => {
    expect(listState({ ...read, offline: true })).toBe('empty')
    expect(listState({ ...read, offline: true, route: undefined })).toBe('notFound')
  })

  it('says that a read failed before it says that something is missing', () => {
    expect(listState({ ...read, route: undefined, routeRead: failed })).toBe('failed')
    expect(listState({ ...read, ascentsRead: failed, offline: true })).toBe('failed')
  })
})
