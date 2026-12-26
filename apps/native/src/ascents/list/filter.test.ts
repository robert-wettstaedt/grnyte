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
    ascentsRead: true,
    guidebookSynced: true,
    route: {},
    routeRead: true,
    shown: 0,
    userId: 1,
  }

  it('says a route is missing only once the guidebook has arrived', () => {
    expect(listState({ ...read, guidebookSynced: false, route: undefined })).toBe('loading')
    expect(listState({ ...read, route: undefined })).toBe('notFound')
  })

  it('does not call a route missing while it is still being read', () => {
    expect(listState({ ...read, route: undefined, routeRead: false })).toBe('loading')
  })

  it('waits for who is reading, or their own ascents would start among the others', () => {
    expect(listState({ ...read, shown: 2, userId: undefined })).toBe('loading')
  })

  it('says there are no ascents only once the activity has arrived and the read answered', () => {
    expect(listState({ ...read, activitySynced: false })).toBe('loading')
    expect(listState({ ...read, ascentsRead: false })).toBe('loading')
    expect(listState(read)).toBe('empty')
  })

  it('shows the rows that are here while more may come', () => {
    expect(listState({ ...read, activitySynced: false, shown: 2 })).toBe('rows')
  })
})
