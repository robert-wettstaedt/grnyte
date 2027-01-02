import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { expect, it } from 'vitest'
import type { LogbookAscent } from '../../../ascents/logbook/ascent'
import type { AscentType } from '../../../ascents/types'
import { projectsOf, sortProjects, typesOf } from './order'

const project = (routeFk: number, sessions: number, lastSession: number) => ({ lastSession, routeFk, sessions })
const LIST = [project(1, 2, 30), project(2, 5, 10), project(3, 5, 20), project(4, 1, 40)]
const ids = (list: readonly { routeFk: number }[]) => list.map(({ routeFk }) => routeFk)

it('puts the latest session first', () => {
  expect(ids(sortProjects(LIST, 'recent'))).toEqual([4, 1, 3, 2])
})

it('puts the most sessions first, and among equals the latest', () => {
  expect(ids(sortProjects(LIST, 'sessions'))).toEqual([3, 2, 1, 4])
})

it('leaves the list it was given as it is', () => {
  sortProjects(LIST, 'sessions')
  expect(ids(LIST)).toEqual([1, 2, 3, 4])
})

const ascent = (route: number, day: number, type: AscentType) =>
  ({ dateTime: day * DAY_MS, route: { id: route }, type, uuid: `${route}-${day}` }) as LogbookAscent

it('reads open and completed projects from the days of a logbook', () => {
  const days = groupByDay([
    // Sent on the third day, repeated later: three sessions, dated by the send.
    ascent(1, 1, 'attempt'),
    ascent(1, 2, 'attempt'),
    ascent(1, 3, 'redpoint'),
    ascent(1, 9, 'repeat'),
    // Only attempts, two of them on one day.
    ascent(2, 4, 'attempt'),
    ascent(2, 4, 'attempt'),
    ascent(2, 6, 'attempt'),
    ascent(3, 8, 'attempt'),
    // Sent on the second day: neither.
    ascent(4, 1, 'attempt'),
    ascent(4, 2, 'flash'),
  ])
  expect(projectsOf(days, 'recent')).toEqual({
    completed: [project(1, 3, 3 * DAY_MS)],
    open: [project(3, 1, 8 * DAY_MS), project(2, 2, 6 * DAY_MS)],
  })
  expect(ids(projectsOf(days, 'sessions').open)).toEqual([2, 3])
})

it('says how the climber of the days did on each route', () => {
  const days = groupByDay([ascent(1, 1, 'attempt'), ascent(1, 3, 'redpoint'), ascent(2, 4, 'attempt')])
  expect(typesOf(days)).toEqual(
    new Map([
      [1, 'redpoint'],
      [2, 'attempt'],
    ]),
  )
})
